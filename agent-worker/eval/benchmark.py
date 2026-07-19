"""A/B benchmark for the live-interview matcher's embedding model + threshold.

Builds an in-memory index over data/quiz-bank.json for each model under test
(independent of the ingested Chroma, so models can be compared cleanly), embeds
each spoken test utterance, and reports match quality + score separation.

Used by:
  Step 2 — confirm a stronger model actually helps before committing.
  Step 4 — read a data-driven threshold from real positive/negative scores.
  Step 8 — end-to-end before/after accuracy.

Run:  python -m eval.benchmark
      python -m eval.benchmark all-MiniLM-L6-v2 BAAI/bge-base-en-v1.5
"""
from __future__ import annotations

import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CORPUS_PATH = os.path.join(ROOT, "data", "quiz-bank.json")
PAIRS_PATH = os.path.join(HERE, "test_pairs.json")

# Models to compare by default. A tuple value carries an optional query prefix
# (bge-v1.5 recommends a retrieval instruction on the QUERY side for asymmetric
# search; question-to-question here is near-symmetric, so we test without it).
DEFAULT_MODELS = ["all-MiniLM-L6-v2", "BAAI/bge-base-en-v1.5"]


def load():
    corpus = json.load(open(CORPUS_PATH, encoding="utf-8"))["items"]
    pairs = json.load(open(PAIRS_PATH, encoding="utf-8"))
    return corpus, pairs["positives"], pairs["negatives"]


def embed_all(model_name, texts, query_prefix=""):
    from sentence_transformers import SentenceTransformer

    model = SentenceTransformer(model_name)
    if query_prefix:
        texts = [query_prefix + t for t in texts]
    vecs = model.encode(texts, normalize_embeddings=True, convert_to_numpy=True, show_progress_bar=False)
    return vecs


def run_model(model_name, corpus, positives, negatives, query_prefix=""):
    qtexts = [c["text"] for c in corpus]
    doc_vecs = embed_all(model_name, qtexts)  # corpus embedded plain

    pos_spoken = [p["spoken"] for p in positives]
    neg_spoken = [n["spoken"] for n in negatives]
    pos_vecs = embed_all(model_name, pos_spoken, query_prefix)
    neg_vecs = embed_all(model_name, neg_spoken, query_prefix)

    def topk(qv, k=5):
        sims = doc_vecs @ qv  # normalized → cosine == dot
        idx = np.argsort(-sims)[:k]
        return [(int(i), float(sims[i])) for i in idx]

    hit1 = hit5 = 0
    pos_top1_sims, correct_sims = [], []
    per_pair = []
    for p, qv in zip(positives, pos_vecs):
        expect = p["expect"].lower()
        ranked = topk(qv, 5)
        top1_i, top1_s = ranked[0]
        pos_top1_sims.append(top1_s)
        top1_hit = expect in qtexts[top1_i].lower()
        rank = next((r + 1 for r, (i, _) in enumerate(ranked) if expect in qtexts[i].lower()), None)
        if top1_hit:
            hit1 += 1
            correct_sims.append(top1_s)
        elif rank is not None:
            # correct answer is in top-5 — capture its sim for threshold analysis
            correct_sims.append(next(s for i, s in ranked if expect in qtexts[i].lower()))
        if rank == 1:
            pass
        if rank is not None and rank <= 5:
            hit5 += 1
        per_pair.append({
            "spoken": p["spoken"], "top1_sim": top1_s, "top1_hit": top1_hit,
            "correct_rank": rank, "matched": qtexts[top1_i],
        })

    neg_top1_sims = [max(float(s) for _, s in topk(qv, 1)) for qv in neg_vecs]

    n = len(positives)
    return {
        "model": model_name,
        "hit@1": hit1 / n, "hit@5": hit5 / n,
        "pos_top1_mean": float(np.mean(pos_top1_sims)),
        "pos_top1_min": float(np.min(pos_top1_sims)),
        "correct_mean": float(np.mean(correct_sims)) if correct_sims else 0.0,
        "correct_min": float(np.min(correct_sims)) if correct_sims else 0.0,
        "neg_max": float(np.max(neg_top1_sims)),
        "neg_mean": float(np.mean(neg_top1_sims)),
        "per_pair": per_pair,
    }


def main():
    models = sys.argv[1:] or DEFAULT_MODELS
    corpus, positives, negatives = load()
    print(f"corpus={len(corpus)}  positives={len(positives)}  negatives={len(negatives)}\n")

    results = []
    for m in models:
        print(f"── embedding + scoring with {m} …")
        r = run_model(m, corpus, positives, negatives)
        results.append(r)

    hdr = f"{'model':<28} {'hit@1':>6} {'hit@5':>6} {'pos_min':>8} {'correct_min':>12} {'neg_max':>8} {'neg_mean':>9} {'separation':>11}"
    print("\n" + hdr)
    print("-" * len(hdr))
    for r in results:
        sep = r["correct_min"] - r["neg_max"]
        print(f"{r['model']:<28} {r['hit@1']:>6.2f} {r['hit@5']:>6.2f} {r['pos_top1_min']:>8.3f} "
              f"{r['correct_min']:>12.3f} {r['neg_max']:>8.3f} {r['neg_mean']:>9.3f} {sep:>11.3f}")

    # Per-pair detail for the LAST (assumed candidate) model, to eyeball misses.
    r = results[-1]
    print(f"\nper-pair ({r['model']}):")
    for pp in r["per_pair"]:
        flag = "OK " if pp["top1_hit"] else ("~r%s" % pp["correct_rank"] if pp["correct_rank"] else "MISS")
        print(f"  [{pp['top1_sim']:.3f}] {flag:>5}  {pp['spoken'][:52]:<52} -> {pp['matched'][:46]}")

    # Suggested threshold from data: below every true match but above every negative.
    print("\nthreshold guidance (per model):")
    for r in results:
        lo, hi = r["neg_max"], r["correct_min"]
        mid = (lo + hi) / 2
        print(f"  {r['model']:<28} negatives≤{lo:.3f}  true-matches≥{hi:.3f}  → candidate threshold ≈ {mid:.3f}"
              + ("  (OVERLAP: no clean cut)" if hi <= lo else ""))


if __name__ == "__main__":
    main()

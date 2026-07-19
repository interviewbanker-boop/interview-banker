"""End-to-end BEFORE/AFTER matcher benchmark (Step 8).

Compares the full retrieval pipeline as it was vs as it is now, on the same
20 spoken paraphrases + 6 negatives:

  BEFORE : 103-question corpus (finance open-ended only)
           + all-MiniLM-L6-v2  + RAW utterance      + threshold 0.72
  AFTER  : 362-question curated corpus
           + BAAI/bge-base-en-v1.5 + CLEANED utterance + threshold 0.75

(The Step-5 LLM re-ranker is an additional precision layer on top of AFTER;
it needs a live DeepSeek key so it's validated separately in rerank tests.)

Run:  python -m eval.end_to_end
"""
from __future__ import annotations

import json
import os

import numpy as np
from sentence_transformers import SentenceTransformer

from rag.normalize import clean_question

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CORPUS = json.load(open(os.path.join(ROOT, "data", "quiz-bank.json"), encoding="utf-8"))["items"]
PAIRS = json.load(open(os.path.join(HERE, "test_pairs.json"), encoding="utf-8"))

CONFIGS = {
    "BEFORE (103 + MiniLM + raw + 0.72)": {
        "corpus": [c for c in CORPUS if c["source"] == "finance-open-ended"],
        "model": "all-MiniLM-L6-v2",
        "clean": False,
        "threshold": 0.72,
    },
    "AFTER  (362 + bge + cleaned + 0.75)": {
        "corpus": CORPUS,
        "model": "BAAI/bge-base-en-v1.5",
        "clean": True,
        "threshold": 0.75,
    },
}


def evaluate(cfg):
    model = SentenceTransformer(cfg["model"])
    qtexts = [c["text"] for c in cfg["corpus"]]
    D = model.encode(qtexts, normalize_embeddings=True, show_progress_bar=False)

    def top1(utt):
        u = clean_question(utt) if cfg["clean"] else utt
        v = model.encode([u], normalize_embeddings=True, show_progress_bar=False)[0]
        s = D @ v
        i = int(np.argmax(s))
        return float(s[i]), qtexts[i]

    thr = cfg["threshold"]
    correct_accepted = present = 0
    wrong_accepted = 0
    rows = []
    for p in PAIRS["positives"]:
        e = p["expect"].lower()
        in_corpus = any(e in t.lower() for t in qtexts)
        present += in_corpus
        sim, matched = top1(p["spoken"])
        accepted = sim >= thr
        is_correct = e in matched.lower()
        if accepted and is_correct:
            correct_accepted += 1
        elif accepted and not is_correct:
            wrong_accepted += 1
        rows.append((p["spoken"], sim, accepted, is_correct, in_corpus, matched))

    # negatives: accepted = false positive
    neg_fp = sum(1 for n in PAIRS["negatives"] if top1(n["spoken"])[0] >= thr)

    n = len(PAIRS["positives"])
    return {
        "answered_correctly": correct_accepted, "n": n,
        "target_present_in_corpus": present,
        "wrong_answer_returned": wrong_accepted,
        "false_positive_on_negatives": neg_fp, "neg_n": len(PAIRS["negatives"]),
        "rows": rows,
    }


def main():
    print(f"corpus sizes — full={len(CORPUS)}  103-subset={sum(1 for c in CORPUS if c['source']=='finance-open-ended')}")
    print(f"positives={len(PAIRS['positives'])}  negatives={len(PAIRS['negatives'])}\n")
    results = {}
    for name, cfg in CONFIGS.items():
        print(f"… running {name}")
        results[name] = evaluate(cfg)

    print("\n" + "=" * 78)
    for name, r in results.items():
        print(f"\n{name}")
        print(f"  questions correctly answered at Tier 1 : {r['answered_correctly']}/{r['n']}")
        print(f"  (target question even present in corpus): {r['target_present_in_corpus']}/{r['n']}")
        print(f"  wrong pre-written answer returned       : {r['wrong_answer_returned']}")
        print(f"  false positives on non-questions        : {r['false_positive_on_negatives']}/{r['neg_n']}")

    # show which AFTER positives were unmatchable BEFORE (corpus gap)
    after = results["AFTER  (362 + bge + cleaned + 0.75)"]
    before = results["BEFORE (103 + MiniLM + raw + 0.72)"]
    print("\nper-question (AFTER):")
    for (spoken, sim, acc, corr, inc, matched), (_, bsim, bacc, bcorr, binc, _) in zip(after["rows"], before["rows"]):
        tag = "OK  " if (acc and corr) else "MISS"
        gap = "" if binc else "  [NEW: not in old 103 corpus]"
        print(f"  {tag} bge={sim:.3f} (was MiniLM={bsim:.3f}) {spoken[:44]:<44}{gap}")


if __name__ == "__main__":
    main()

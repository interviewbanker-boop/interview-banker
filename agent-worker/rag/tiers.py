"""The shared 3-tier answer hierarchy — used by BOTH Mock Interview (in the
LiveKit agent) and AI Interview Notes (via the Next /api/rag/answer proxy).

  Tier 1  quiz-bank   — top quiz cosine >= QUIZ_MATCH_THRESHOLD → pre-written
                        model answer, NO LLM call (fastest path).
  Tier 2  vault       — else top vault relevance >= VAULT_RELEVANCE_FLOOR →
                        DeepSeek grounded on the top-k retrieved chunks
                        (small prompt: k chunks, not whole docs).
  Tier 3  ungrounded  — else plain DeepSeek (last resort).

Every call logs the chosen tier + all similarity scores so thresholds can be
tuned from real data.
"""
from __future__ import annotations

import logging

from . import store
from .config import (
    QUESTION_LLM_REWRITE,
    QUIZ_MATCH_THRESHOLD,
    QUIZ_RERANK_BAND,
    QUIZ_RERANK_ENABLED,
    QUIZ_RERANK_SKIP_ABOVE,
    QUIZ_RERANK_TOP_K,
    VAULT_RELEVANCE_FLOOR,
    VAULT_TOP_K,
)
from .embeddings import embed_one
from .llm import deepseek_answer
from .normalize import canonicalize_question, clean_question
from .rerank import rerank

log = logging.getLogger("rag.tiers")


def answer_question(question: str, categories: list[str] | None = None) -> dict:
    raw = (question or "").strip()
    if not raw:
        return {"tier": "ungrounded", "answer": "", "scores": {}}

    # ── Step 3: clean the live transcript before embedding ────
    # Deterministic strip always; optional cheap LLM canonicalization behind a
    # flag. Both raw and cleaned are logged so the impact is directly evaluable.
    cleaned = clean_question(raw)
    q = canonicalize_question(cleaned) if QUESTION_LLM_REWRITE else cleaned
    if q != raw:
        log.info("cleanup raw=%r cleaned=%r final=%r", raw[:90], cleaned[:90], q[:90])

    emb = embed_one(q)

    # ── Tier 1: quiz-bank match (cosine candidates + re-rank) ─
    quiz = store.query_quiz(emb, k=QUIZ_RERANK_TOP_K, categories=categories)
    quiz_sim = quiz[0]["similarity"] if quiz else 0.0
    best = None
    decided_by = None

    if quiz:
        rerank_floor = QUIZ_MATCH_THRESHOLD - QUIZ_RERANK_BAND
        if quiz_sim >= QUIZ_RERANK_SKIP_ABOVE or not QUIZ_RERANK_ENABLED:
            # Near-verbatim (or re-rank disabled): accept top-1 on cosine alone.
            if quiz_sim >= QUIZ_MATCH_THRESHOLD:
                best, decided_by = quiz[0], "cosine"
        elif quiz_sim >= rerank_floor:
            # Ambiguous band: let the re-ranker pick the true match (if any).
            idx = rerank(q, quiz[:QUIZ_RERANK_TOP_K])
            if idx is not None:
                best, decided_by = quiz[idx], "rerank"
        # else: below the re-rank floor → too weak, skip to Tier 2/3.

    if best is not None:
        log.info(
            "tier=quiz-bank via=%s top1=%.4f accepted=%r q=%r",
            decided_by, quiz_sim, best["question"][:70], q[:70],
        )
        return {
            "tier": "quiz-bank",
            "answer": best["answer"],
            "scores": {"quiz": round(quiz_sim, 4)},
            "matchedQuestion": best["question"],
            "decidedBy": decided_by,
        }

    # ── Tier 2: vault-grounded generation ─────────────────────
    vault = store.query_vault(emb, k=VAULT_TOP_K)
    vault_sim = vault[0]["similarity"] if vault else 0.0
    if vault and vault_sim >= VAULT_RELEVANCE_FLOOR:
        chunks = [c for c in vault if c["similarity"] >= VAULT_RELEVANCE_FLOOR][:VAULT_TOP_K]
        grounding = "\n\n".join(
            f"[{c['source']}{(' — ' + c['heading']) if c['heading'] else ''}]\n{c['text']}"
            for c in chunks
        )
        answer = deepseek_answer(q, grounding=grounding)
        log.info(
            "tier=vault-grounded quiz=%.4f vault=%.4f chunks=%d q=%r",
            quiz_sim, vault_sim, len(chunks), q[:70],
        )
        return {
            "tier": "vault-grounded",
            "answer": answer,
            "scores": {"quiz": round(quiz_sim, 4), "vault": round(vault_sim, 4)},
        }

    # ── Tier 3: ungrounded DeepSeek fallback ──────────────────
    # Log BEFORE the call so a hang/failure here is distinguishable from Tier 3
    # never being reached (no such line would appear at all in that case).
    log.info(
        "tier=ungrounded REACHED — calling DeepSeek (quiz=%.4f vault=%.4f) q=%r",
        quiz_sim, vault_sim, q[:70],
    )
    answer = deepseek_answer(q, grounding=None)
    log.info("tier=ungrounded DONE answer_chars=%d q=%r", len(answer or ""), q[:70])
    return {
        "tier": "ungrounded",
        "answer": answer,
        "scores": {"quiz": round(quiz_sim, 4), "vault": round(vault_sim, 4)},
    }

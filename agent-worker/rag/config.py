"""Shared RAG configuration — thresholds and connection settings.

All tunables are NAMED and env-overridable (never magic numbers buried in
logic). Read the thresholds from real per-call logs (tiers.py logs tier +
scores every call) and adjust via env.
"""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

# Load agent-worker/.env for EVERY consumer of this config — the FastAPI RAG
# service (uvicorn rag.service:app), the LiveKit agent, ingest, and eval.
# Previously only mock_interview_agent.py called load_dotenv(), so running the
# browser-facing RAG service left DEEPSEEK_API_KEY empty and Tier 2/3 silently
# returned a "not configured" placeholder instead of calling DeepSeek. Loading
# here (imported first thing by every entrypoint) guarantees a single, correct
# env-resolution path. Explicit path so cwd doesn't matter. override=True makes
# the committed .env authoritative WHEN THE FILE EXISTS (dev): this defends
# against a stray/placeholder DEEPSEEK_API_KEY in the shell silently shadowing
# the real key — a failure mode we actually hit. In prod there is normally no
# .env file, so load_dotenv is a no-op and real deploy env vars are used as-is.
load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=True)


def _f(name: str, default: float) -> float:
    try:
        return float(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def _i(name: str, default: int) -> int:
    try:
        return int(os.environ.get(name, default))
    except (TypeError, ValueError):
        return default


def _b(name: str, default: bool) -> bool:
    v = os.environ.get(name)
    if v is None:
        return default
    return v.strip().lower() in ("1", "true", "yes", "on")


# ── Embeddings ────────────────────────────────────────────────
# bge-base-en-v1.5 (768-dim) replaced all-MiniLM-L6-v2 (384-dim) after an A/B
# benchmark (eval/benchmark.py, 20 spoken paraphrases + 6 negatives): both hit
# the right question (hit@1 0.95 / hit@5 1.00), but bge nearly DOUBLES score
# separation (0.066 → 0.128) and lifts true matches into 0.80–0.98 (MiniLM:
# 0.56–0.82). That separation is what makes a stable threshold possible.
# Self-hosted, free, CPU-fine at this scale. Re-run the full ingest after any
# change — embeddings from different models are NOT comparable.
EMBEDDING_MODEL = os.environ.get("RAG_EMBEDDING_MODEL", "BAAI/bge-base-en-v1.5")

# ── Thresholds (cosine similarity, 0..1) ──────────────────────
# Tier 1 quiz-bank hit. Set from real benchmark data (eval/benchmark.py, bge +
# Step-3 cleanup, 20 spoken paraphrases + 6 negatives):
#   genuine matches ≥ 0.818   |   unrelated chatter ≤ 0.677
# 0.75 sits in that gap with ~0.07 margin on each side. It is deliberately on
# the RECALL side: a Tier-1 miss just costs an LLM call (Tier 2/3), whereas a
# false positive returns a wrong pre-written answer. The Step-5 re-ranker
# confirms borderline candidates, so this can stay moderate rather than high.
# (Old value 0.72 was tuned for all-MiniLM, whose scale was lower/narrower.)
QUIZ_MATCH_THRESHOLD = _f("RAG_QUIZ_MATCH_THRESHOLD", 0.75)

# Recall cushion below the threshold. When re-ranking is ON, the effective
# Tier-1 decision (see tiers.py) is:
#   cosine ≥ QUIZ_RERANK_SKIP_ABOVE          → accept on cosine (fast path)
#   [QUIZ_MATCH_THRESHOLD - BAND, SKIP_ABOVE) → LLM re-ranker decides
#   below that                                → reject (fall to Tier 2/3)
# The band lets genuine paraphrases that land just UNDER the threshold still be
# rescued by the re-ranker, while the re-ranker also filters lexically-close but
# different questions that score ABOVE it. (When re-ranking is OFF, plain
# QUIZ_MATCH_THRESHOLD cosine accept/reject is used instead.)
QUIZ_RERANK_BAND = _f("RAG_QUIZ_RERANK_BAND", 0.10)

# How many top quiz candidates to pull for re-ranking (Step 5).
QUIZ_RERANK_TOP_K = _i("RAG_QUIZ_RERANK_TOP_K", 5)

# Near-verbatim matches are unambiguous — accept them on cosine alone and skip
# the re-rank LLM call, preserving Tier 1's instant/$0 fast path. Only the
# ambiguous middle band [threshold-band, this) is sent to the re-ranker.
QUIZ_RERANK_SKIP_ABOVE = _f("RAG_QUIZ_RERANK_SKIP_ABOVE", 0.92)

# Master switch for the Step-5 re-ranker. On by default; disable to fall back to
# pure-cosine Tier-1 accept/reject at QUIZ_MATCH_THRESHOLD.
QUIZ_RERANK_ENABLED = _b("RAG_QUIZ_RERANK_ENABLED", True)

# Tier 2 vault relevance floor. Below this, vault chunks aren't relevant enough
# to ground on → fall through to Tier 3 (ungrounded). NOTE: bge-base compresses
# similarities UPWARD vs all-MiniLM (unrelated text scores ~0.60–0.68 here, not
# ~0.30), so the old MiniLM floor of 0.45 would let irrelevant chunks through.
# 0.70 is a scaled estimate; re-tune from real logs once the vault is populated.
VAULT_RELEVANCE_FLOOR = _f("RAG_VAULT_RELEVANCE_FLOOR", 0.70)

# Keep prompts small: retrieve a few chunks, not the whole vault.
VAULT_TOP_K = _i("RAG_VAULT_TOP_K", 4)

# ── Live-question cleanup (Step 3) ────────────────────────────
# Deterministic filler/disfluency stripping is always on (instant, $0).
# The optional DeepSeek canonical-rewrite adds latency + cost per question;
# off by default — enable and A/B before committing to it in the live path.
QUESTION_LLM_REWRITE = _b("RAG_QUESTION_LLM_REWRITE", False)

# ── Chroma ────────────────────────────────────────────────────
CHROMA_PERSIST_DIR = os.environ.get("CHROMA_PERSIST_DIR", "./chroma-data")
QUIZ_COLLECTION = "quiz_bank"
VAULT_COLLECTION = "vault"

# ── DeepSeek (OpenAI-compatible chat) — Tier 2/3 generation ────
DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "")
DEEPSEEK_BASE_URL = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
DEEPSEEK_MODEL = os.environ.get("DEEPSEEK_MODEL", "deepseek-chat")

# ── Outbound TLS (mirrors the app's Node story) ───────────────
# Behind a TLS-inspecting corporate proxy, Python `requests` fails cert
# verification the same way Node did before NODE_OPTIONS=--use-system-ca.
# PROPER FIX (dev or prod): set REQUESTS_CA_BUNDLE=/path/to/corp-root-ca.pem —
# `requests` honors it automatically, no code change needed. RAG_TLS_RELAX=1 is
# a DEV-ONLY last resort that disables verification (analogous to the app's
# DEV_TLS_RELAX=1); never enable it in production. See rag/net.py.
TLS_RELAX = _b("RAG_TLS_RELAX", False)

# ── Vault source (Obsidian) — inactive until populated ────────
# Point at the vault root; ingest walks wiki/concepts, wiki/sources, wiki/practice.
VAULT_PATH = os.environ.get("VAULT_PATH", "")

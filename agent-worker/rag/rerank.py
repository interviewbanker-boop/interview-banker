"""Step 5 — LLM re-ranking for Tier-1 precision.

Embedding cosine finds candidates that are lexically/semantically close, but
"close" is not "the same question" — e.g. two DCF questions that ask about
different things can both score high. This module takes the top-k quiz
candidates and asks DeepSeek a single cheap, structured question: which
candidate (if any) is actually asking the SAME thing as the live question?

Kept intentionally cheap: a short classification prompt, temperature 0, a
handful of output tokens, and a fail-OPEN policy (on any error we return None
and the caller falls back to its cosine decision) so re-ranking can never make
Tier 1 worse than it was without it.
"""
from __future__ import annotations

import logging
import re

import requests

from . import net
from .config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL

log = logging.getLogger("rag.rerank")

_SYSTEM = (
    "You match a live, transcribed interview question to a list of known bank "
    "questions. Two questions MATCH only if a correct answer to one would fully "
    "answer the other — same topic AND same thing being asked. Being about the "
    "same general area is NOT enough. Reply with ONLY the number (1-based) of the "
    "single best matching question, or 0 if none truly match. No other text."
)

_NUM = re.compile(r"-?\d+")


def rerank(question: str, candidates: list[dict], timeout: float = 8.0) -> int | None:
    """Return the 0-based index of the matching candidate, or None (no match /
    error / not configured). `candidates` are dicts with a "question" key,
    ordered by cosine similarity (best first)."""
    if not candidates:
        return None
    if not DEEPSEEK_API_KEY:
        return None  # fail open — caller keeps its cosine decision

    listing = "\n".join(f"{i + 1}. {c['question']}" for i, c in enumerate(candidates))
    user = f"Live question:\n{question}\n\nKnown questions:\n{listing}\n\nBest match number (0 if none):"

    try:
        resp = net.post(
            f"{DEEPSEEK_BASE_URL.rstrip('/')}/v1/chat/completions",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            },
            json={
                "model": DEEPSEEK_MODEL,
                "max_tokens": 4,
                "temperature": 0.0,
                "messages": [
                    {"role": "system", "content": _SYSTEM},
                    {"role": "user", "content": user},
                ],
            },
            timeout=timeout,
        )
        if resp.status_code != 200:
            log.warning("rerank failed %s: %s", resp.status_code, resp.text[:120])
            return None
        data = resp.json()
        content = (data.get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
        m = _NUM.search(content)
        if not m:
            return None
        n = int(m.group())
        if n <= 0 or n > len(candidates):
            return None  # 0 = "none match", or out-of-range → no confirmed match
        return n - 1
    except requests.RequestException as e:
        log.warning("rerank request failed: %s", e)
        return None

"""DeepSeek (OpenAI-compatible) chat for Tier 2 (grounded) and Tier 3
(ungrounded) answer generation.

Mirrors the app's live-coaching hint style (src/lib/deepseek-feedback.ts
generateHint): a direct, concise investment-banking answer — not a framework
or "you should mention" coaching. When grounding chunks are supplied (Tier 2),
the answer must stay consistent with them.
"""
from __future__ import annotations

import logging

import requests

from . import net
from .config import DEEPSEEK_API_KEY, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL

log = logging.getLogger("rag.llm")

_SYSTEM = (
    "You are an investment banking expert answering a live interview question. "
    "Give the DIRECT answer in 2-4 short sentences, including the formula if there "
    "is one. Do not give structural advice or say 'you should mention'. If you are "
    "unsure, say so briefly and give the closest relevant information."
)

_GROUNDED_SUFFIX = (
    "\n\nUse ONLY the following reference notes for facts; stay consistent with them "
    "and do not contradict them. If they don't cover the question, answer from general "
    "IB knowledge and say so briefly.\n\nREFERENCE NOTES:\n{grounding}"
)


def deepseek_answer(question: str, grounding: str | None = None) -> str:
    # Fail-open, but log each failure mode DISTINCTLY so "no answer appeared"
    # reports are fast to triage: (a) key missing/unloaded, (b) auth rejected
    # (invalid/expired/quota key), (c) any other API/network failure. Each
    # returns a different placeholder so the cause is visible end-to-end.
    if not DEEPSEEK_API_KEY:
        log.error(
            "DeepSeek KEY MISSING: DEEPSEEK_API_KEY is empty at runtime. The "
            "value in agent-worker/.env was not loaded (check load_dotenv in "
            "config.py / the process env). Tier 2/3 cannot call DeepSeek."
        )
        return "Answer generation is not configured."

    system = _SYSTEM + (_GROUNDED_SUFFIX.format(grounding=grounding) if grounding else "")
    try:
        resp = net.post(
            f"{DEEPSEEK_BASE_URL.rstrip('/')}/v1/chat/completions",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            },
            json={
                "model": DEEPSEEK_MODEL,
                "max_tokens": 350,
                "temperature": 0.3,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": f"Q: {question}"},
                ],
            },
            timeout=30,
        )
        if resp.status_code in (401, 403):
            log.error(
                "DeepSeek AUTH FAILED (%s): the API key was rejected "
                "(invalid/expired/over-quota). Body: %s",
                resp.status_code, resp.text[:200],
            )
            return "Answer temporarily unavailable."
        if resp.status_code != 200:
            log.error("DeepSeek API error %s: %s", resp.status_code, resp.text[:200])
            return "Answer temporarily unavailable."
        data = resp.json()
        return (data.get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
    except requests.RequestException as e:
        log.error("DeepSeek request failed (network/timeout): %s", e)
        return "Answer temporarily unavailable."

"""Clean a live-transcribed question before embedding (Step 3).

STT output of a spoken interviewer question is noisy — leading discourse markers
("so", "well", "okay so"), vocalized fillers ("um", "uh"), hedges ("kind of",
"you know"), false-start word repeats, and inconsistent whitespace. The written
bank questions are clean, so cleaning the query side narrows the gap the
embedding model has to bridge.

Two stages:
  clean_question(raw)         — deterministic, instant, $0. Always applied.
  canonicalize_question(raw)  — optional cheap DeepSeek rewrite to a canonical
                                question form. Off by default (adds latency +
                                cost per question); enable via
                                RAG_QUESTION_LLM_REWRITE=1 and A/B it.
"""
from __future__ import annotations

import logging
import re

import requests

from . import net
from .config import (
    DEEPSEEK_API_KEY,
    DEEPSEEK_BASE_URL,
    DEEPSEEK_MODEL,
)

log = logging.getLogger("rag.normalize")

# Purely vocalized fillers — never content words, safe to drop anywhere.
_VOCAL_FILLERS = re.compile(r"\b(?:um+|uh+|uhm+|erm+|err+|ah+|hmm+|mm+|mhm+|huh)\b", re.IGNORECASE)

# Hedge phrases — conversational padding, drop anywhere. ("kind of"/"sort of"
# are dropped too: in interview questions they're hedges, and dropping them
# moves paraphrases like "what kind of IRR…" closer to the clean bank wording.)
_HEDGE_PHRASES = [
    re.compile(p, re.IGNORECASE)
    for p in (
        r"\byou know what i mean\b",
        r"\byou know\b",
        r"\bi mean\b",
        r"\bkind of\b",
        r"\bsort of\b",
        r"\bkinda\b",
        r"\bsorta\b",
    )
]

# Leading discourse markers — stripped iteratively from the FRONT only, so the
# same words are preserved if they carry meaning later in the sentence.
_LEADING_MARKERS = re.compile(
    r"^(?:\s*(?:so|well|okay|ok|yeah|yep|yes|right|now|like|basically|actually|"
    r"anyway|alright|i guess|let'?s see|let me see|i mean|you know)\b[\s,]*)+",
    re.IGNORECASE,
)

# Immediate word repeats from false starts: "what what is" -> "what is".
_DUP_WORD = re.compile(r"\b(\w+)(?:\s+\1\b)+", re.IGNORECASE)


def clean_question(raw: str) -> str:
    """Deterministic filler/disfluency strip + whitespace normalization."""
    if not raw:
        return ""
    text = raw.strip()
    text = _VOCAL_FILLERS.sub(" ", text)
    for pat in _HEDGE_PHRASES:
        text = pat.sub(" ", text)
    # strip leading markers repeatedly (they nest: "so well okay …")
    prev = None
    while prev != text:
        prev = text
        text = _LEADING_MARKERS.sub("", text, count=1).lstrip()
    text = _DUP_WORD.sub(r"\1", text)
    text = re.sub(r"\s+([?.!,;:])", r"\1", text)   # no space before punctuation
    text = re.sub(r"\s+", " ", text).strip()
    # If we somehow stripped everything, fall back to the original.
    return text if text else raw.strip()


_REWRITE_SYSTEM = (
    "You rewrite a rough, transcribed spoken interview question into ONE clean, "
    "canonical written question. Fix grammar and remove filler, but preserve the "
    "exact meaning and any finance terms/acronyms. Output ONLY the rewritten "
    "question — no quotes, no preamble, no explanation."
)


def canonicalize_question(text: str, timeout: float = 8.0) -> str:
    """Optional cheap DeepSeek rewrite to canonical form. Fail-safe: returns the
    input unchanged on any error or if DeepSeek isn't configured."""
    if not text or not DEEPSEEK_API_KEY:
        return text
    try:
        resp = net.post(
            f"{DEEPSEEK_BASE_URL.rstrip('/')}/v1/chat/completions",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
            },
            json={
                "model": DEEPSEEK_MODEL,
                "max_tokens": 60,
                "temperature": 0.0,
                "messages": [
                    {"role": "system", "content": _REWRITE_SYSTEM},
                    {"role": "user", "content": text},
                ],
            },
            timeout=timeout,
        )
        if resp.status_code != 200:
            log.warning("canonicalize failed %s: %s", resp.status_code, resp.text[:120])
            return text
        data = resp.json()
        out = (data.get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
        # Guard against the model returning junk / empty / an over-long paragraph.
        out = out.strip().strip('"').strip()
        if not out or len(out) > 300:
            return text
        return out
    except requests.RequestException as e:
        log.warning("canonicalize request failed: %s", e)
        return text

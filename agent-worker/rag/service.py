"""FastAPI wrapper over the shared 3-tier RAG layer.

Run (dev):  uvicorn rag.service:app --host 0.0.0.0 --port 8000
The Next.js app calls POST /rag/answer via /api/rag/answer; the LiveKit agent
imports tiers.answer_question directly (in-process).
"""
from __future__ import annotations

import logging

from fastapi import FastAPI
from pydantic import BaseModel

from . import store
from .tiers import answer_question

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="InterviewBanker RAG")


class AnswerRequest(BaseModel):
    question: str
    # Optional Step-7 topic scoping. When present, Tier-1 retrieval is
    # restricted to these corpus categories (e.g. ["Valuation","LBO"]).
    categories: list[str] | None = None


@app.get("/healthz")
def healthz() -> dict:
    try:
        return {"status": "ok", **store.counts()}
    except Exception as e:  # noqa: BLE001 — health must not raise
        return {"status": "degraded", "error": str(e)}


@app.post("/rag/answer")
def rag_answer(req: AnswerRequest) -> dict:
    return answer_question(req.question, categories=req.categories)

"""Ingest Collection A (quiz bank) into Chroma.

Reads agent-worker/data/quiz-bank.json (produced by
`node scripts/dump-quiz-bank.mjs`), embeds each question's TEXT with
all-MiniLM, and upserts {embedding, document=text, metadata={answer,category}}.

Run:  python -m ingest.quiz_bank
"""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from rag import store  # noqa: E402
from rag.config import EMBEDDING_MODEL  # noqa: E402
from rag.embeddings import embed  # noqa: E402

DATA_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "quiz-bank.json")


def main() -> None:
    if not os.path.exists(DATA_PATH):
        raise SystemExit(
            f"[quiz-ingest] {DATA_PATH} not found. Run `node scripts/dump-quiz-bank.mjs` first."
        )

    with open(DATA_PATH, encoding="utf-8") as f:
        payload = json.load(f)
    items = payload["items"]
    print(f"[quiz-ingest] embedding {len(items)} questions with {EMBEDDING_MODEL}…")

    texts = [it["text"] for it in items]
    embeddings = embed(texts)

    store.upsert_quiz(
        ids=[it["id"] for it in items],
        embeddings=embeddings,
        documents=texts,
        metadatas=[{"answer": it["answer"], "category": it.get("category", "")} for it in items],
    )
    print(f"[quiz-ingest] done. collection counts = {store.counts()}")


if __name__ == "__main__":
    main()

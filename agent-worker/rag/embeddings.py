"""Sentence embeddings (model from config.EMBEDDING_MODEL), L2-normalized.

Default model is BAAI/bge-base-en-v1.5 (see config.py for the benchmark that
chose it). Normalized vectors mean cosine similarity == dot product, and
Chroma's cosine space returns distance = 1 - cosine, so similarity = 1 - distance.

The SAME embed() is used for BOTH corpus ingest and live queries, so the model
can never drift between the two sides. bge-v1.5 supports an asymmetric-retrieval
query instruction, but question→question matching is near-symmetric and the
benchmark showed no need for it, so we embed both sides plainly.
"""
from __future__ import annotations

from functools import lru_cache

from .config import EMBEDDING_MODEL


@lru_cache(maxsize=1)
def _model():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(EMBEDDING_MODEL)


def embed(texts: list[str]) -> list[list[float]]:
    """Return one normalized embedding per input text."""
    if not texts:
        return []
    vecs = _model().encode(
        texts,
        normalize_embeddings=True,  # L2-normalize → cosine == dot
        convert_to_numpy=True,
    )
    return [v.tolist() for v in vecs]


def embed_one(text: str) -> list[float]:
    return embed([text])[0]

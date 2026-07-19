"""Chroma vector store — two collections (quiz_bank, vault), cosine space.

We pass embeddings explicitly (computed by embeddings.py) rather than letting
Chroma embed, so the SAME model is guaranteed everywhere. Chroma's cosine
space returns distance = 1 - cosine_similarity; helpers convert back to a
0..1 similarity.
"""
from __future__ import annotations

from functools import lru_cache

from .config import CHROMA_PERSIST_DIR, QUIZ_COLLECTION, VAULT_COLLECTION


@lru_cache(maxsize=1)
def _client():
    import chromadb

    return chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)


def _collection(name: str):
    return _client().get_or_create_collection(
        name=name, metadata={"hnsw:space": "cosine"}
    )


def _sim_from_distance(distance: float) -> float:
    # cosine space: distance = 1 - cosine_similarity
    return max(0.0, min(1.0, 1.0 - float(distance)))


# ── Quiz bank (Collection A) ──────────────────────────────────

def upsert_quiz(ids, embeddings, documents, metadatas) -> None:
    _collection(QUIZ_COLLECTION).upsert(
        ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas
    )


def query_quiz(embedding: list[float], k: int = 1, categories: list[str] | None = None) -> list[dict]:
    col = _collection(QUIZ_COLLECTION)
    if col.count() == 0:
        return []
    # Optional metadata-scoped retrieval (Step 7): restrict to the session's
    # selected topic categories before the vector search, for precision + speed.
    where = None
    if categories:
        where = {"category": {"$in": list(categories)}} if len(categories) > 1 else {"category": categories[0]}
    res = col.query(
        query_embeddings=[embedding],
        n_results=min(k, col.count()),
        where=where,
        include=["documents", "metadatas", "distances"],
    )
    out = []
    docs = res.get("documents", [[]])[0]
    metas = res.get("metadatas", [[]])[0]
    dists = res.get("distances", [[]])[0]
    for i in range(len(docs)):
        out.append(
            {
                "question": docs[i],
                "answer": (metas[i] or {}).get("answer", ""),
                "category": (metas[i] or {}).get("category", ""),
                "similarity": _sim_from_distance(dists[i]),
            }
        )
    return out


# ── Vault (Collection B) ──────────────────────────────────────

def upsert_vault(ids, embeddings, documents, metadatas) -> None:
    _collection(VAULT_COLLECTION).upsert(
        ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas
    )


def delete_vault_ids(ids) -> None:
    if ids:
        _collection(VAULT_COLLECTION).delete(ids=ids)


def get_vault_meta_by_source(source: str) -> dict:
    """Return {id: content_hash} for existing chunks of a source file."""
    col = _collection(VAULT_COLLECTION)
    if col.count() == 0:
        return {}
    got = col.get(where={"source": source}, include=["metadatas"])
    ids = got.get("ids", [])
    metas = got.get("metadatas", [])
    return {ids[i]: (metas[i] or {}).get("hash", "") for i in range(len(ids))}


def query_vault(embedding: list[float], k: int) -> list[dict]:
    col = _collection(VAULT_COLLECTION)
    if col.count() == 0:
        return []
    res = col.query(
        query_embeddings=[embedding],
        n_results=min(k, col.count()),
        include=["documents", "metadatas", "distances"],
    )
    out = []
    docs = res.get("documents", [[]])[0]
    metas = res.get("metadatas", [[]])[0]
    dists = res.get("distances", [[]])[0]
    for i in range(len(docs)):
        out.append(
            {
                "text": docs[i],
                "source": (metas[i] or {}).get("source", ""),
                "heading": (metas[i] or {}).get("heading", ""),
                "similarity": _sim_from_distance(dists[i]),
            }
        )
    return out


def counts() -> dict:
    return {
        "quiz_bank": _collection(QUIZ_COLLECTION).count(),
        "vault": _collection(VAULT_COLLECTION).count(),
    }

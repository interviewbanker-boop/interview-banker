"""Ingest Collection B (Obsidian finance vault) into Chroma — INCREMENTAL.

Walks VAULT_PATH/wiki/{concepts,sources,practice}/**/*.md, chunks by markdown
heading, embeds, and upserts. Incremental: each chunk stores a content hash in
metadata; unchanged chunks are skipped, and stale chunks for a changed file are
deleted — so editing one note does NOT trigger a full re-embed.

GATED: the vault is currently empty/schema-only. With no VAULT_PATH (or no
matching files), this is a no-op and Tier 2 simply returns nothing → the tier
logic falls through to Tier 3. Do not treat an empty run as "vault ingested".

Run:  VAULT_PATH=/path/to/vault python -m ingest.vault
"""
from __future__ import annotations

import hashlib
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from rag import store  # noqa: E402
from rag.config import VAULT_PATH  # noqa: E402
from rag.embeddings import embed  # noqa: E402

SUBDIRS = ["wiki/concepts", "wiki/sources", "wiki/practice"]
HEADING_RE = re.compile(r"^#{1,6}\s+.*$", re.MULTILINE)


def _chunk_by_heading(text: str) -> list[tuple[str, str]]:
    """Return [(heading, chunk_text)] split on markdown headings."""
    matches = list(HEADING_RE.finditer(text))
    if not matches:
        body = text.strip()
        return [("", body)] if body else []
    chunks: list[tuple[str, str]] = []
    for i, m in enumerate(matches):
        heading = m.group(0).lstrip("#").strip()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[start:end].strip()
        if body:
            chunks.append((heading, body))
    return chunks


def _hash(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8")).hexdigest()[:16]


def _iter_md_files(root: str):
    for sub in SUBDIRS:
        base = os.path.join(root, sub)
        if not os.path.isdir(base):
            continue
        for dirpath, _dirs, files in os.walk(base):
            for name in files:
                if name.lower().endswith(".md"):
                    yield os.path.join(dirpath, name)


def main() -> None:
    if not VAULT_PATH or not os.path.isdir(VAULT_PATH):
        print(f"[vault-ingest] VAULT_PATH not set or missing ({VAULT_PATH!r}) — nothing to ingest (Tier 2 stays inactive).")
        return

    files = list(_iter_md_files(VAULT_PATH))
    if not files:
        print("[vault-ingest] no markdown files under wiki/{concepts,sources,practice} — nothing to ingest.")
        return

    added = skipped = deleted = 0
    for path in files:
        source = os.path.relpath(path, VAULT_PATH).replace("\\", "/")
        with open(path, encoding="utf-8", errors="replace") as f:
            text = f.read()
        chunks = _chunk_by_heading(text)

        existing = store.get_vault_meta_by_source(source)  # {id: hash}
        fresh_ids: set[str] = set()

        upsert_ids, upsert_emb_texts, upsert_docs, upsert_metas = [], [], [], []
        for idx, (heading, body) in enumerate(chunks):
            cid = f"{source}::{idx}"
            fresh_ids.add(cid)
            h = _hash(heading + "\n" + body)
            if existing.get(cid) == h:
                skipped += 1
                continue
            upsert_ids.append(cid)
            upsert_emb_texts.append((heading + "\n" + body).strip())
            upsert_docs.append(body)
            upsert_metas.append({"source": source, "heading": heading, "hash": h})

        if upsert_ids:
            embeddings = embed(upsert_emb_texts)
            store.upsert_vault(upsert_ids, embeddings, upsert_docs, upsert_metas)
            added += len(upsert_ids)

        # Delete stale chunks whose section was removed from the file.
        stale = [cid for cid in existing if cid not in fresh_ids]
        if stale:
            store.delete_vault_ids(stale)
            deleted += len(stale)

    print(f"[vault-ingest] files={len(files)} upserted={added} skipped={skipped} deleted={deleted} counts={store.counts()}")


if __name__ == "__main__":
    main()

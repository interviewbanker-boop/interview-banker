"""
Knowledge Base — Local ChromaDB + Multi-Layer Document Ingestion.

PDF extraction pipeline (4 layers, best-effort):
  1. pymupdf (fitz)   — handles embedded fonts, multi-column, complex encoding
  2. pdfplumber       — best layout preservation for text-based PDFs
  3. pypdf            — broad compatibility fallback
  4. OCR (pytesseract) — image-based PDFs (scanned, slide exports)

Other formats: DOCX (python-docx), TXT/MD (direct read)

Storage: ChromaDB embedded + SentenceTransformer (local CPU, free).
Each ingestion step is logged with byte-level detail for debugging.
"""

import logging
from pathlib import Path
from typing import Optional

logger = logging.getLogger(__name__)


class KnowledgeBase:
    """Document ingestion, chunking, embedding, and semantic search."""

    def __init__(
        self, persist_dir: Optional[str] = None,
        collection_name: str = "interview_knowledge",
        embedding_model: str = "all-MiniLM-L6-v2",
        chunk_size: int = 500, chunk_overlap: int = 100,
    ):
        self.persist_dir = persist_dir or str(
            Path(__file__).resolve().parent.parent / "knowledge_base"
        )
        self.collection_name = collection_name
        self.embedding_model = embedding_model
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self._client = None
        self._collection = None
        self._embedding_fn = None
        self._initialized = False
        self._init_error: Optional[str] = None
        # Diagnostic info from last ingestion
        self._last_diagnostic: str = ""
        self._ocr_available: Optional[bool] = None  # cached check

    def _ensure_initialized(self) -> bool:
        if self._initialized:
            return True
        try:
            import chromadb
            from chromadb.utils import embedding_functions

            Path(self.persist_dir).mkdir(parents=True, exist_ok=True)
            logger.info(f"KB persist dir: {self.persist_dir}")

            self._client = chromadb.PersistentClient(path=self.persist_dir)
            logger.info("ChromaDB client created")

            # Use local-only mode for HuggingFace (avoids SSL issues in
            # corporate/restricted environments). Model must be pre-cached to
            # ~/.cache/huggingface/hub/ via:
            #   python -c "from huggingface_hub import snapshot_download; import ssl, os; ssl._create_default_https_context = ssl._create_unverified_context; snapshot_download('sentence-transformers/all-MiniLM-L6-v2')"
            import os as _os
            _os.environ.setdefault("HF_HUB_OFFLINE", "1")
            _os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
            _os.environ.setdefault("HF_HUB_DISABLE_SSL_VERIFY", "1")
            _os.environ.setdefault("CURL_CA_BUNDLE", "")
            _os.environ.setdefault("REQUESTS_CA_BUNDLE", "")

            # Try to use locally cached model first
            import huggingface_hub
            try:
                cache_path = huggingface_hub.try_to_load_from_cache(
                    "sentence-transformers/all-MiniLM-L6-v2", "adapter_config.json"
                )
                if cache_path:
                    logger.info(f"Using cached model from: {cache_path}")
            except Exception:
                pass

            self._embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
                model_name=self.embedding_model,
            )
            logger.info(f"Embedding model loaded: {self.embedding_model}")

            self._collection = self._client.get_or_create_collection(
                name=self.collection_name,
                embedding_function=self._embedding_fn,
                metadata={"hnsw:space": "cosine"},
            )
            count = self._collection.count()
            logger.info(f"Collection '{self.collection_name}' ready: {count} existing chunks")

            self._initialized = True
            self._init_error = None
            return True
        except Exception as e:
            self._init_error = str(e)
            logger.error(f"KB init FAILED: {e}")
            return False

    # ---- OCR availability check (cached) ----

    def _check_ocr_available(self) -> bool:
        """Check if pytesseract + pdf2image + Tesseract binary are available."""
        if self._ocr_available is not None:
            return self._ocr_available

        try:
            import pytesseract
            import pdf2image
            # Try to find tesseract
            try:
                version = pytesseract.get_tesseract_version()
                logger.info(f"Tesseract OCR available: v{version}")
                self._ocr_available = True
                return True
            except pytesseract.TesseractNotFoundError:
                # Try common Windows install path
                import os
                common_paths = [
                    r"C:\Program Files\Tesseract-OCR\tesseract.exe",
                    r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
                    os.path.expanduser(r"~\AppData\Local\Programs\Tesseract-OCR\tesseract.exe"),
                ]
                for p in common_paths:
                    if os.path.exists(p):
                        pytesseract.pytesseract.tesseract_cmd = p
                        logger.info(f"Tesseract found at: {p}")
                        self._ocr_available = True
                        return True
                logger.warning(
                    "Tesseract OCR not found. Install from: "
                    "https://github.com/UB-Mannheim/tesseract/wiki"
                )
                self._ocr_available = False
                return False
        except ImportError:
            logger.warning("pytesseract or pdf2image not installed. OCR unavailable.")
            self._ocr_available = False
            return False

    # ---- Document Ingestion ----

    def ingest_file(self, file_path: str) -> int:
        """
        Full ingestion pipeline. Returns chunks added (0 = skipped/empty/error).
        Diagnostic details stored in self._last_diagnostic.
        """
        self._last_diagnostic = ""
        logger.info(f"--- INGESTION START: {file_path} ---")

        if not self._ensure_initialized():
            self._last_diagnostic = f"KB not initialized: {self._init_error}"
            logger.error(self._last_diagnostic)
            return 0

        path = Path(file_path)
        if not path.exists():
            self._last_diagnostic = f"File not found: {file_path}"
            logger.warning(self._last_diagnostic)
            return 0

        suffix = path.suffix.lower()
        file_size = path.stat().st_size
        logger.info(f"  File: {path.name} ({suffix}, {file_size:,} bytes)")

        # ---- Step 1: Extract text ----
        text = ""
        extraction_method = ""

        try:
            if suffix == ".pdf":
                text, extraction_method = self._read_pdf(path)
            elif suffix in (".docx", ".doc"):
                text = self._read_docx(path)
                extraction_method = "python-docx" if text else ""
            elif suffix in (".txt", ".md", ".markdown", ".text"):
                text = path.read_text(encoding="utf-8", errors="replace")
                extraction_method = "direct-read" if text else ""
            else:
                self._last_diagnostic = f"Unsupported file type: {suffix}"
                logger.warning(f"  {self._last_diagnostic}")
                return 0
        except Exception as e:
            self._last_diagnostic = f"Extraction crashed: {type(e).__name__}: {e}"
            logger.error(f"  {self._last_diagnostic}")
            return 0

        if not text or not text.strip():
            if suffix == ".pdf":
                self._last_diagnostic = (
                    f"PDF extraction FAILED — all 4 methods returned empty. "
                    f"File: {path.name} ({file_size:,} bytes). "
                    f"This is likely an image-based PDF (scanned document or slide export). "
                    f"Install Tesseract OCR from https://github.com/UB-Mannheim/tesseract/wiki "
                    f"then run: pip install pytesseract pdf2image"
                )
            else:
                self._last_diagnostic = (
                    f"No text extracted from {path.name} ({file_size:,} bytes). "
                    f"Method tried: {extraction_method or 'none'}. File may be empty or corrupted."
                )
            logger.warning(f"  DIAGNOSTIC: {self._last_diagnostic}")
            return 0

        logger.info(f"  Step 1 OK: {len(text):,} chars via {extraction_method}")

        # ---- Step 2: Chunk ----
        chunks = self._chunk_text(text)
        if not chunks:
            self._last_diagnostic = f"Chunking produced 0 chunks from {len(text):,} chars"
            logger.warning(f"  {self._last_diagnostic}")
            return 0
        logger.info(f"  Step 2 OK: {len(chunks)} chunks (~{sum(len(c) for c in chunks)//max(len(chunks),1)} chars avg)")

        # ---- Step 3: Remove old chunks for this file ----
        source_path = str(path.absolute())
        try:
            existing = self._collection.get(where={"source_file": source_path})
            if existing and existing.get("ids") and len(existing["ids"]) > 0:
                self._collection.delete(ids=existing["ids"])
                logger.info(f"  Step 3: Replaced {len(existing['ids'])} old chunks for {path.name}")
            else:
                logger.info(f"  Step 3: First ingest for {path.name}")
        except Exception as e:
            logger.warning(f"  Step 3 NON-FATAL: {e}")

        # ---- Step 4: Store ----
        ids = [f"{path.stem}_{i}" for i in range(len(chunks))]
        metadatas = [{
            "source_file": source_path,
            "source_name": path.name,
            "chunk_index": i,
            "total_chunks": len(chunks),
            "extraction_method": extraction_method,
        } for i in range(len(chunks))]

        try:
            self._collection.add(ids=ids, documents=chunks, metadatas=metadatas)
            logger.info(f"  Step 4 OK: {len(chunks)} chunks added")
        except Exception as e:
            self._last_diagnostic = f"ChromaDB add failed: {type(e).__name__}: {e}"
            logger.error(f"  {self._last_diagnostic}")
            return 0

        # ---- Step 5: Confirm ----
        count = self._collection.count()
        self._last_diagnostic = f"OK: {path.name} — {len(chunks)} chunks via {extraction_method}"
        logger.info(f"  Step 5: Collection total = {count} chunks")
        logger.info(f"--- INGESTION COMPLETE: {path.name} → {len(chunks)} chunks ---")
        return len(chunks)

    def ingest_directory(self, dir_path: str) -> dict[str, int]:
        """Ingest all supported files in a directory."""
        if not self._ensure_initialized():
            return {}
        path = Path(dir_path)
        if not path.is_dir():
            return {}
        supported = {".pdf", ".docx", ".doc", ".txt", ".md", ".markdown", ".text"}
        results = {}
        for f in sorted(path.iterdir()):
            if f.suffix.lower() in supported:
                try:
                    results[f.name] = self.ingest_file(str(f))
                except Exception as e:
                    logger.error(f"Ingest crash {f.name}: {e}")
                    results[f.name] = -1
        return results

    def clear(self):
        if not self._ensure_initialized():
            return
        self._client.delete_collection(self.collection_name)
        self._collection = self._client.get_or_create_collection(
            name=self.collection_name, embedding_function=self._embedding_fn,
            metadata={"hnsw:space": "cosine"},
        )
        logger.info("Knowledge base cleared")

    def get_diagnostic(self) -> str:
        """Return the diagnostic message from the last ingestion."""
        return self._last_diagnostic

    # ---- Retrieval ----

    def search(self, query: str, top_k: int = 5, min_relevance: float = 0.25) -> list[dict]:
        if not self._ensure_initialized():
            return []
        count = self._collection.count()
        if count == 0:
            return []
        n = min(top_k, count)
        try:
            results = self._collection.query(query_texts=[query], n_results=n)
        except Exception as e:
            logger.error(f"Search failed: {e}")
            return []

        docs = results.get("documents", [[]])[0]
        metas = results.get("metadatas", [[]])[0]
        dists = results.get("distances", [[]])[0]

        output = []
        for i, doc in enumerate(docs):
            dist = dists[i] if i < len(dists) else 1.0
            relevance = max(0.0, 1.0 - float(dist))
            if relevance < min_relevance:
                continue
            meta = metas[i] if i < len(metas) else {}
            output.append({
                "text": doc,
                "source_name": meta.get("source_name", "?"),
                "relevance_score": round(relevance, 3),
            })
        return output

    def get_stats(self) -> dict:
        try:
            if not self._ensure_initialized():
                return {
                    "total_chunks": 0, "unique_documents": 0,
                    "document_names": [],
                    "error": self._init_error or "KB not initialized",
                }
            count = self._collection.count()
            sources = set()
            if count > 0:
                try:
                    all_data = self._collection.get()
                    if all_data and all_data.get("metadatas"):
                        for m in all_data["metadatas"]:
                            if m and m.get("source_name"):
                                sources.add(m["source_name"])
                except Exception:
                    pass
            return {
                "total_chunks": count,
                "unique_documents": len(sources),
                "document_names": sorted(sources),
                "ocr_available": self._check_ocr_available(),
            }
        except Exception as e:
            return {"total_chunks": 0, "unique_documents": 0, "document_names": [], "error": str(e)}

    # ================================================================
    # PDF Readers — 4-layer extraction pipeline
    # ================================================================

    def _read_pdf(self, path: Path) -> tuple[str, str]:
        """
        Try to extract text from a PDF. Returns (text, method_used).

        Layer 1: pymupdf (fitz) — best for complex PDFs, embedded fonts, slides
        Layer 2: pdfplumber — best layout preservation for text-based PDFs
        Layer 3: pypdf — broad compatibility fallback
        Layer 4: pytesseract OCR — image-based PDFs (scanned/slide exports)
        """
        file_size = path.stat().st_size
        logger.info(f"    Reading PDF: {path.name} ({file_size:,} bytes, {file_size//1024} KB)")

        # ---- Layer 1: pymupdf (fitz) ----
        try:
            import fitz  # pymupdf
            logger.info(f"    Layer 1: Trying pymupdf (fitz)...")
            doc = fitz.open(str(path))
            page_count = len(doc)
            logger.info(f"      {page_count} pages, metadata: {doc.metadata}")

            pages_text = []
            for i, page in enumerate(doc):
                t = page.get_text("text")  # "text" mode: preserves reading order
                if t and t.strip():
                    pages_text.append(t.strip())

            doc.close()
            text = "\n\n".join(pages_text)

            if text.strip() and len(text.strip()) > 50:
                logger.info(f"    pymupdf OK: {len(text):,} chars from {page_count} pages")
                return text, "pymupdf"
            else:
                # Try "blocks" mode for multi-column layouts
                logger.info(f"    pymupdf text mode returned {len(text)} chars — trying blocks mode...")
                doc = fitz.open(str(path))
                blocks_text = []
                for page in doc:
                    blocks = page.get_text("blocks")
                    for block in blocks:
                        if block[6].strip():  # block[6] is the text content
                            blocks_text.append(block[6].strip())
                doc.close()
                text = "\n\n".join(blocks_text)
                if text.strip() and len(text.strip()) > 50:
                    logger.info(f"    pymupdf blocks OK: {len(text):,} chars from {page_count} pages")
                    return text, "pymupdf-blocks"
                else:
                    logger.info(f"    pymupdf blocks returned {len(text)} chars — trying next layer...")
        except ImportError:
            logger.info(f"    Layer 1 SKIP: pymupdf not installed (pip install pymupdf)")
        except Exception as e:
            logger.warning(f"    Layer 1 FAIL: pymupdf error: {type(e).__name__}: {e}")

        # ---- Layer 2: pdfplumber ----
        try:
            import pdfplumber
            logger.info(f"    Layer 2: Trying pdfplumber...")
            with pdfplumber.open(str(path)) as pdf:
                pages_text = []
                for page in pdf.pages:
                    t = page.extract_text()
                    if t and t.strip():
                        pages_text.append(t.strip())
                text = "\n\n".join(pages_text)
            if text.strip() and len(text.strip()) > 50:
                logger.info(f"    pdfplumber OK: {len(text):,} chars from {len(pdf.pages)} pages")
                return text, "pdfplumber"
            else:
                logger.info(f"    pdfplumber returned {len(text)} chars — trying next layer...")
        except ImportError:
            logger.info(f"    Layer 2 SKIP: pdfplumber not installed")
        except Exception as e:
            logger.warning(f"    Layer 2 FAIL: pdfplumber error: {type(e).__name__}: {e}")

        # ---- Layer 3: pypdf ----
        try:
            import pypdf
            logger.info(f"    Layer 3: Trying pypdf...")
            reader = pypdf.PdfReader(str(path))
            pages_text = []
            for page in reader.pages:
                t = page.extract_text()
                if t and t.strip():
                    pages_text.append(t.strip())
            text = "\n\n".join(pages_text)
            if text.strip() and len(text.strip()) > 50:
                logger.info(f"    pypdf OK: {len(text):,} chars from {len(reader.pages)} pages")
                return text, "pypdf"
            else:
                logger.info(f"    pypdf returned {len(text)} chars — trying OCR layer...")
        except ImportError:
            logger.info(f"    Layer 3 SKIP: pypdf not installed")
        except Exception as e:
            logger.warning(f"    Layer 3 FAIL: pypdf error: {type(e).__name__}: {e}")

        # ---- Layer 4: OCR for image-based PDFs ----
        if self._check_ocr_available():
            try:
                logger.info(f"    Layer 4: Trying OCR (pytesseract + pdf2image)...")
                text, method = self._ocr_pdf(path)
                if text.strip() and len(text.strip()) > 50:
                    return text, method
                else:
                    logger.info(f"    OCR returned insufficient text ({len(text)} chars)")
            except Exception as e:
                logger.error(f"    Layer 4 FAIL: OCR error: {type(e).__name__}: {e}")
        else:
            logger.warning(
                f"    Layer 4 SKIP: OCR unavailable. "
                f"Install Tesseract from https://github.com/UB-Mannheim/tesseract/wiki "
                f"and run: pip install pytesseract pdf2image"
            )

        # All layers failed
        logger.warning(
            f"    ALL 4 LAYERS FAILED for {path.name}. "
            f"File size: {file_size:,} bytes. "
            f"This PDF likely contains only images with no embedded text layer. "
            f"Install Tesseract OCR for image-based PDF support."
        )
        return "", ""

    def _ocr_pdf(self, path: Path) -> tuple[str, str]:
        """
        Convert PDF pages to images, then OCR each page.
        Returns (text, method_string).
        """
        import pytesseract
        from pdf2image import convert_from_path

        logger.info(f"      Converting PDF pages to images...")
        # Convert at 300 DPI for good OCR quality
        images = convert_from_path(str(path), dpi=300)
        logger.info(f"      {len(images)} page images generated, starting OCR...")

        pages_text = []
        for i, img in enumerate(images):
            try:
                t = pytesseract.image_to_string(img, lang="eng")
                if t and t.strip():
                    pages_text.append(t.strip())
                if (i + 1) % 5 == 0:
                    logger.info(f"      OCR progress: {i+1}/{len(images)} pages")
            except Exception as e:
                logger.warning(f"      OCR page {i+1} failed: {e}")

        text = "\n\n".join(pages_text)
        logger.info(f"      OCR complete: {len(text):,} chars from {len(images)} pages")
        return text, f"OCR-tesseract"

    # ---- DOCX Reader ----

    def _read_docx(self, path: Path) -> str:
        try:
            import docx
        except ImportError:
            logger.error("python-docx not installed")
            return ""

        try:
            doc = docx.Document(str(path))
            parts = [p.text for p in doc.paragraphs if p.text.strip()]
            table_count = 0
            for table in doc.tables:
                table_count += 1
                for row in table.rows:
                    row_parts = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_parts:
                        parts.append(" | ".join(row_parts))
            text = "\n\n".join(parts)
            logger.info(f"    DOCX OK: {len(text):,} chars, {len(doc.paragraphs)} paras, {table_count} tables")
            return text
        except Exception as e:
            logger.error(f"    DOCX error: {type(e).__name__}: {e}")
            return ""

    # ---- Chunking ----

    def _chunk_text(self, text: str) -> list[str]:
        text = text.strip()
        if not text:
            return []
        if len(text) <= self.chunk_size:
            return [text]

        chunks = []
        start = 0
        text_len = len(text)

        while start < text_len:
            end = start + self.chunk_size
            if end >= text_len:
                chunk = text[start:].strip()
                if chunk:
                    chunks.append(chunk)
                break

            window = text[start:end + 60]
            # Priority 1: paragraph
            br = window.rfind("\n\n")
            if br > self.chunk_size // 2:
                end = start + br
            # Priority 2: sentence
            elif max(window.rfind(". "), window.rfind("? "), window.rfind("! ")) > self.chunk_size // 2:
                br = max(window.rfind(". "), window.rfind("? "), window.rfind("! "))
                end = start + br + 1
            # Priority 3: newline
            elif window.rfind("\n") > self.chunk_size // 3:
                end = start + window.rfind("\n")
            # Priority 4: space
            elif window.rfind(" ") > self.chunk_size // 4:
                end = start + window.rfind(" ")

            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)
            start = end - self.chunk_overlap
            if start <= 0 or start >= end:
                start = end

        return chunks

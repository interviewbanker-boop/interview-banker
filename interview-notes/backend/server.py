"""
Real-Time Interview Notes — Low-Latency Backend Server

FastAPI + WebSocket server that:
1. Receives streaming audio from browser or desktop client
2. Routes to Deepgram for real-time STT (Nova-3, ~247ms median TTFS)
3. Detects utterance boundaries and triggers Claude extraction
4. Streams structured notes + follow-up suggestions to the frontend
5. Saves full transcript + notes to sessions/ folder after each session
6. (v0.3) Detects interviewer questions → RAG over local KB → live answer hints

Single-user prototype — one active session at a time.

Modes:
  - "interviewer": notes on candidate responses + follow-up suggestions
  - "candidate":  detects interviewer questions → KB retrieval → answer hints
  - "both":       runs both pipelines
"""

import asyncio
import json
import logging
import os
import re
import time
from datetime import datetime
from pathlib import Path
from typing import Optional

import anthropic
import httpx

# ---- Environment setup (MUST be before any ML imports) ----
# Use local-only HuggingFace mode to avoid SSL issues in corporate environments.
# Pre-cache the model first:
#   python -c "from huggingface_hub import snapshot_download; import ssl, os; ssl._create_default_https_context = ssl._create_unverified_context; snapshot_download('sentence-transformers/all-MiniLM-L6-v2')"
import os as _os
_os.environ.setdefault("HF_HUB_OFFLINE", "1")
_os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
_os.environ.setdefault("HF_HUB_DISABLE_SSL_VERIFY", "1")

from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File
from fastapi.responses import FileResponse

from backend.stt_client import STTClient, STTConfig
from backend.extractor import NoteExtractor
from backend.answer_hinter import AnswerHinter
from backend.knowledge_base import KnowledgeBase
from backend.role_presets import get_all_roles, get_role_context

load_dotenv(override=True)

# ---- Logging ----
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("server")

# ---- Configuration ----
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY", "").strip()
ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "").strip()
CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-haiku-4-5-20251001")
DEEPGRAM_MODEL = os.getenv("DEEPGRAM_MODEL", "nova-3")
ENDPOINTING_MS = int(os.getenv("ENDPOINTING_MS", "300"))
DEFAULT_LANGUAGE = os.getenv("DEFAULT_LANGUAGE", "en")
DEFAULT_MODE = os.getenv("DEFAULT_MODE", "both")

SUPPORTED_LANGUAGES = {
    "en": "English", "pt": "Portuguese", "es": "Spanish", "fr": "French",
}

# Paths
SESSIONS_DIR = Path(__file__).resolve().parent.parent / "sessions"
DOCUMENTS_DIR = Path(__file__).resolve().parent.parent / "documents"

# ---- FastAPI App ----
app = FastAPI(title="Interview Notes", version="0.3.0")

# ---- Global State ----
_active_session: Optional["Session"] = None
# Shared knowledge base (across sessions)
_knowledge_base: Optional[KnowledgeBase] = None


def get_kb() -> KnowledgeBase:
    global _knowledge_base
    if _knowledge_base is None:
        _knowledge_base = KnowledgeBase()
    return _knowledge_base


class Session:
    """Holds all state for one recording session."""

    def __init__(self, ws: WebSocket, language: str = DEFAULT_LANGUAGE, mode: str = DEFAULT_MODE):
        self.ws = ws
        self.session_id = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        self.language = language
        self.mode = mode  # "interviewer" | "candidate" | "both"
        self.stt_config = STTConfig(
            api_key=DEEPGRAM_API_KEY,
            model=DEEPGRAM_MODEL,
            language=language,
            endpointing_ms=ENDPOINTING_MS,
        )
        self.stt = STTClient(self.stt_config)
        self.extractor = NoteExtractor(api_key=ANTHROPIC_API_KEY, model=CLAUDE_MODEL)
        self.hinter = AnswerHinter(
            api_key=ANTHROPIC_API_KEY,
            model=CLAUDE_MODEL,
            knowledge_base=get_kb(),
        )
        self.job_context: str = ""
        self.utterance_count: int = 0
        self.is_listening: bool = False
        self.full_transcript: list[dict] = []
        self.all_notes: list[dict] = []
        self.all_hints: list[dict] = []
        self._auto_notes_task: Optional[asyncio.Task] = None
        self._last_auto_notes_at: float = 0.0
        # Pre-initialize all metrics so they exist even if session ends early (Bug #2 fix)
        self.stats = {
            "utterances_processed": 0,
            "total_extraction_latency_ms": 0.0,
            "total_hint_latency_ms": 0.0,
            "questions_detected": 0,
            "avg_extraction_latency_ms": 0.0,
            "avg_hint_latency_ms": 0.0,
            "language": language,
            "mode": mode,
        }

    async def send(self, msg: dict):
        """Send JSON to frontend. Logs failures (was silently swallowing errors)."""
        try:
            await self.ws.send_json(msg)
        except Exception as e:
            logger.warning(f"WS SEND FAILED [{msg.get('type', '?')}]: {e}")

    # ---- STT Callbacks ----

    async def handle_transcript(self, data: dict):
        """Fire on every Deepgram result. Count utterances + detect questions immediately."""
        is_final = data.get("is_final", False)
        text = (data.get("text") or "").strip()

        # Always forward to frontend for live transcript display
        await self.send({"type": "transcript", **data})

        if not is_final or not text:
            return

        # Store final transcript
        self.full_transcript.append({
            "speaker": data.get("speaker", "Unknown"),
            "text": text,
            "timestamp_ms": data.get("start_ms", 0),
            "is_final": True,
        })

        # Increment utterance count on every final transcript
        self.utterance_count += 1
        self.stats["utterances_processed"] += 1
        utterance_id = f"utt_{self.utterance_count}"

        logger.info(
            f"[{self.session_id}] Utt #{self.utterance_count}: "
            f"\"{text[:80]}...\" ({len(text)} chars) mode={self.mode}"
        )

        # Send utterance count to frontend
        await self.send({
            "type": "utterance_end",
            "utterance_id": utterance_id,
            "text": text,
            "start_ms": data.get("start_ms", 0),
            "duration_ms": data.get("duration_ms", 0),
            "utterance_count": self.utterance_count,
        })

        # ---- Question detection + Claude hint (server-side) ----
        if self.mode in ("candidate", "both") and self.is_listening:
            is_question = self._quick_question_check(text.lstrip())
            if is_question:
                self.stats["questions_detected"] += 1
                logger.info(f"[{self.session_id}] QUESTION #{self.stats['questions_detected']}: \"{text[:60]}...\"")

                # Send classification to frontend (increments Questions counter)
                await self.send({
                    "type": "classification",
                    "utterance_id": utterance_id,
                    "classification": "interviewer_question",
                })

                # Fire Claude hint IMMEDIATELY — don't wait for UtteranceEnd
                asyncio.create_task(self._fire_hint(text, utterance_id))

        # ---- Notes pipeline (interviewer mode) ----
        if self.mode in ("interviewer", "both") and self.is_listening:
            self.extractor.add_utterance(
                speaker=data.get("speaker", "Speaker"), text=text,
                timestamp_ms=data.get("start_ms", 0.0),
            )
            asyncio.create_task(self._run_notes_pipeline(text, utterance_id))

    async def handle_utterance_end(self, data: dict):
        """Deepgram UtteranceEnd — already handled in handle_transcript. No-op now."""
        pass

    async def _run_notes_pipeline(self, text: str, utterance_id: str):
        """Extract notes + follow-up with KB context injection."""
        dt_start = time.monotonic()

        # Inject KB context into extractor before the call
        kb = get_kb()
        kb_results = kb.search(text, top_k=3)
        if kb_results:
            kb_context = "\n".join(
                f"[{r['source_name']}] {r['text'][:300]}" for r in kb_results
            )
            self.extractor.set_job_context(
                self.job_context + "\n\nREFERENCE MATERIALS:\n" + kb_context
                if self.job_context else
                "REFERENCE MATERIALS:\n" + kb_context
            )
        elif self.job_context:
            self.extractor.set_job_context(self.job_context)

        async def extract():
            try:
                async for event in self.extractor.extract_notes(text, utterance_id):
                    await self.send(event)
                    if event["type"] == "notes_complete":
                        self.all_notes.append({
                            "utterance_id": utterance_id,
                            "utterance_text": text[:200],
                            "notes": event.get("notes", {}),
                            "latency_ms": event.get("latency_ms", 0),
                        })
            except Exception as e:
                logger.error(f"Notes error: {e}")

        async def followup():
            try:
                result = await self.extractor.suggest_followup(text, utterance_id)
                await self.send(result)
            except Exception as e:
                logger.error(f"Follow-up error: {e}")

        await asyncio.gather(extract(), followup())
        self.stats["total_extraction_latency_ms"] += (time.monotonic() - dt_start) * 1000

        # Per-answer assessment: brief bullet appended to Notes panel
        asyncio.create_task(self._assess_answer(text, utterance_id))

    async def _auto_notes_loop(self, interval: float = 90.0):
        """
        Every 90 seconds, send the accumulated transcript to Claude
        and append a summary bullet to the Notes panel.
        """
        await asyncio.sleep(interval)  # First wait, don't summarize empty transcript

        while self.is_listening:
            try:
                # Only run if we have enough transcript
                if len(self.full_transcript) < 5:
                    await asyncio.sleep(interval)
                    continue

                # Build a summary prompt
                recent_lines = "\n".join(
                    f"[{e['speaker']}]: {e['text']}"
                    for e in self.full_transcript[-20:]
                )

                auto_id = f"auto_{int(time.monotonic())}"

                # Send thinking indicator
                await self.send({"type": "thinking", "active": True})

                # Build prompt with job context + KB
                kb = get_kb()
                ctx = self.job_context or "No job context provided."
                kb_results = kb.search(
                    "key points summary skills experience", top_k=3
                )
                kb_section = ""
                if kb_results:
                    kb_section = "\nREFERENCE MATERIALS:\n" + "\n".join(
                        f"[{r['source_name']}] {r['text'][:300]}" for r in kb_results
                    )

                user_msg = (
                    f"JOB CONTEXT:\n{ctx}\n\n"
                    f"{kb_section}\n"
                    f"INTERVIEW TRANSCRIPT (last 20 lines):\n{recent_lines}\n\n"
                    f"Summarize the candidate's performance so far in bullet points only. "
                    f"No paragraphs. Use these prefixes exactly:\n"
                    f"✅ Strong answer — if the response was technically accurate and complete\n"
                    f"⚠️ Weak answer — if the response was vague, incomplete, or incorrect\n"
                    f"❓ Follow-up suggested — any question worth probing further\n"
                    f"📌 Key topic covered — main concept discussed\n\n"
                    f"Return ONLY bullet points with these prefixes, one per line. "
                    f"No introductory text, no closing text."
                )

                # Stream to frontend
                client = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY, base_url="https://api.anthropic.com", http_client=httpx.AsyncClient(verify=False))
                full = ""
                await self.send({
                    "type": "auto_notes_start",
                    "utterance_id": auto_id,
                })
                async with client.messages.stream(
                    model=CLAUDE_MODEL, max_tokens=400, temperature=0.3,
                    system="You are an expert interview analyst. Summarize in bullet points only. No paragraphs. Use ✅ ⚠️ ❓ 📌 prefixes.",
                    messages=[{"role": "user", "content": user_msg}],
                ) as stream:
                    async for text in stream.text_stream:
                        full += text
                        await self.send({
                            "type": "auto_notes_delta",
                            "utterance_id": auto_id,
                            "delta": text,
                        })

                # Parse — handle both plain bullet text and JSON fallback
                summary = {}
                try:
                    summary = json.loads(full)
                except Exception:
                    # New format: plain bullet points with ✅⚠️❓📌 prefixes
                    bullets = [l.strip() for l in full.split("\n") if l.strip()]
                    if not bullets:
                        m = re.search(r'\{[\s\S]*\}', full)
                        if m:
                            try:
                                summary = json.loads(m.group(0))
                            except Exception:
                                bullets = [full[:300]]
                    summary = {"summary_bullets": bullets} if bullets else {"summary_bullets": [full[:200]]}

                await self.send({
                    "type": "auto_notes_complete",
                    "utterance_id": auto_id,
                    "notes": summary,
                    "latency_ms": 0,
                })

                await self.send({"type": "thinking", "active": False})
                self._last_auto_notes_at = time.monotonic()
                logger.info(f"Auto-notes generated ({len(full)} chars)")

            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Auto-notes error: {e}")
                await self.send({"type": "thinking", "active": False})

            await asyncio.sleep(interval)

    async def _assess_answer(self, text: str, utterance_id: str):
        """
        After each answer, append a brief assessment bullet to the Notes panel
        using ✅⚠️❓📌 prefixes. Runs async — doesn't block the main pipeline.
        """
        if len(text.strip()) < 30:
            return  # Skip very short utterances

        try:
            ctx = self.job_context or "No job context provided."
            kb = get_kb()
            kb_results = kb.search(text, top_k=3)
            kb_section = ""
            if kb_results:
                kb_section = "\nREFERENCE MATERIALS:\n" + "\n".join(
                    f"[{r['source_name']}] {r['text'][:200]}" for r in kb_results
                )

            assess_id = f"assess_{int(time.monotonic())}"

            await self.send({
                "type": "answer_assessment_start",
                "utterance_id": assess_id,
            })

            client = anthropic.AsyncAnthropic(api_key=ANTHROPIC_API_KEY, base_url="https://api.anthropic.com", http_client=httpx.AsyncClient(verify=False))
            full = ""
            async with client.messages.stream(
                model=CLAUDE_MODEL, max_tokens=250, temperature=0.3,
                system="You are an expert interview analyst. Summarize in bullet points only. No paragraphs. Use ✅ ⚠️ ❓ 📌 prefixes.",
                messages=[{
                    "role": "user",
                    "content": (
                        f"JOB CONTEXT:\n{ctx}\n\n"
                        f"{kb_section}\n"
                        f"CANDIDATE'S ANSWER: \"{text[:500]}\"\n\n"
                        f"Assess this answer in bullet points only. No paragraphs. Use these prefixes exactly:\n"
                        f"✅ Strong answer — if the response was technically accurate and complete\n"
                        f"⚠️ Weak answer — if the response was vague, incomplete, or incorrect\n"
                        f"❓ Follow-up suggested — any question worth probing further\n"
                        f"📌 Key topic covered — main concept discussed\n\n"
                        f"Return ONLY bullet points with these prefixes, one per line."
                    ),
                }],
            ) as stream:
                async for chunk in stream.text_stream:
                    full += chunk
                    await self.send({
                        "type": "answer_assessment_delta",
                        "utterance_id": assess_id,
                        "delta": chunk,
                    })

            bullets = [l.strip() for l in full.split("\n") if l.strip()]
            await self.send({
                "type": "answer_assessment_complete",
                "utterance_id": assess_id,
                "bullets": bullets,
            })
            logger.info(f"Answer assessment generated ({len(bullets)} bullets)")

        except Exception as e:
            logger.error(f"Answer assessment error: {e}")

    async def _fire_hint(self, text: str, utterance_id: str):
        """
        Called IMMEDIATELY when a question is detected in handle_transcript.
        Pulls KB chunks → calls Claude → pushes {"type":"hint",...} to frontend.
        Tracks latency for the Avg stat.
        """
        dt_start = time.monotonic()
        print(f"\n[FIRE-HINT] Q: \"{text[:80]}...\"")

        try:
            # 1. KB retrieval — top 5 chunks
            kb = get_kb()
            kb_results = kb.search(text, top_k=5)
            print(f"[FIRE-HINT] KB chunks: {len(kb_results)}")

            # 2. Call Claude with KB + job context
            answer = await self.hinter.generate_answer(text)
            elapsed_ms = (time.monotonic() - dt_start) * 1000
            print(f"[FIRE-HINT] Claude: {len(answer)} chars in {elapsed_ms:.0f}ms")

            # 3. Push to frontend
            await self.send({
                "type": "hint",
                "question": text,
                "answer": answer,
            })
            print(f"[FIRE-HINT] Sent hint to frontend")

            # 4. Store for session history + update stats
            self.all_hints.append({
                "utterance_id": utterance_id,
                "question": text[:200],
                "answer": answer,
                "latency_ms": elapsed_ms,
            })
            self.stats["total_hint_latency_ms"] += elapsed_ms

        except Exception as e:
            print(f"[FIRE-HINT] FAILED: {type(e).__name__}: {e}")
            import traceback
            traceback.print_exc()

    @staticmethod
    def _quick_question_check(text: str) -> bool:
        """
        Fast local check: does this look like an interviewer question?
        Returns True immediately without any API call.
        """
        t = text.strip().lower()
        if not t:
            return False

        # 1. Ends with question mark → always a question
        if t.endswith("?"):
            return True

        # 2. Starts with a question word and is reasonably long
        question_starters = (
            "what", "how", "why", "when", "where", "who",
            "tell me", "walk me", "describe", "explain", "give me",
            "share", "can you", "could you", "would you", "do you",
            "have you", "are you", "what's", "how do", "what are",
            "tell us", "which", "name a", "provide",
        )
        if any(t.startswith(q) for q in question_starters):
            if len(t) > 12:
                return True

        # 3. Contains "?" anywhere and is long enough
        if "?" in t and len(t) > 20:
            return True

        return False

    async def handle_speech_started(self, _data: dict):
        await self.send({"type": "speech_started"})

    async def handle_error(self, error: str):
        await self.send({"type": "error", "message": error})

    # ---- Session Lifecycle ----

    async def start(self):
        await self.stt.connect(
            on_transcript=self.handle_transcript,
            on_utterance_end=self.handle_utterance_end,
            on_error=self.handle_error,
            on_speech_started=self.handle_speech_started,
        )
        await self.stt.start()
        self.is_listening = True
        # Start auto-notes timer (every 90 seconds)
        self._last_auto_notes_at = time.monotonic()
        self._auto_notes_task = asyncio.create_task(self._auto_notes_loop())
        await self.send({"type": "status", "state": "listening"})

    async def stop(self):
        self.is_listening = False

        # Cancel auto-notes timer
        if self._auto_notes_task:
            self._auto_notes_task.cancel()
            try:
                await self._auto_notes_task
            except asyncio.CancelledError:
                pass
            self._auto_notes_task = None

        avg_notes = (
            self.stats["total_extraction_latency_ms"] / max(self.stats["utterances_processed"], 1)
        )
        avg_hints = (
            self.stats["total_hint_latency_ms"] / max(self.stats["questions_detected"], 1)
            if self.stats["questions_detected"] > 0 else 0
        )

        logger.info(
            f"Session {self.session_id} ended. "
            f"Utts: {self.stats['utterances_processed']}, "
            f"Questions: {self.stats['questions_detected']}, "
            f"Avg notes: {avg_notes:.0f}ms, Avg hints: {avg_hints:.0f}ms"
        )

        await self.stt.disconnect()
        saved_path = await self._save_session()

        await self.send({
            "type": "session_ended",
            "stats": {
                **self.stats,
                "avg_extraction_latency_ms": round(avg_notes, 1),
                "avg_hint_latency_ms": round(avg_hints, 1),
                "language": self.language,
                "language_name": SUPPORTED_LANGUAGES.get(self.language, self.language),
                "mode": self.mode,
            },
            "saved_to": str(saved_path) if saved_path else None,
        })

    async def _save_session(self) -> Optional[Path]:
        try:
            session_dir = SESSIONS_DIR / self.session_id
            session_dir.mkdir(parents=True, exist_ok=True)

            # Transcript
            with open(session_dir / "transcript.txt", "w", encoding="utf-8") as f:
                f.write(f"Interview Notes — Session {self.session_id}\n")
                f.write(f"Language: {SUPPORTED_LANGUAGES.get(self.language, self.language)}\n")
                f.write(f"Mode: {self.mode}\n")
                f.write(f"Utterances: {self.stats['utterances_processed']}\n")
                f.write(f"Questions detected: {self.stats['questions_detected']}\n")
                f.write("=" * 60 + "\n\n")
                if self.job_context:
                    f.write(f"Context:\n{self.job_context}\n\n" + "-" * 40 + "\n\n")
                for entry in self.full_transcript:
                    ts = entry.get("timestamp_ms", 0) / 1000
                    m, s = int(ts // 60), int(ts % 60)
                    f.write(f"[{m:02d}:{s:02d}] {entry['speaker']}: {entry['text']}\n\n")

            # Notes
            with open(session_dir / "notes.json", "w", encoding="utf-8") as f:
                json.dump({
                    "session_id": self.session_id,
                    "language": self.language,
                    "mode": self.mode,
                    "notes": self.all_notes,
                }, f, indent=2, ensure_ascii=False)

            # Answer hints
            if self.all_hints:
                with open(session_dir / "hints.json", "w", encoding="utf-8") as f:
                    json.dump({
                        "session_id": self.session_id,
                        "questions_detected": self.stats["questions_detected"],
                        "hints": self.all_hints,
                    }, f, indent=2, ensure_ascii=False)

            # Summary — compute averages locally (Bug #2 fix: avg_notes was not in scope)
            _avg_notes = (
                self.stats["total_extraction_latency_ms"] / max(self.stats["utterances_processed"], 1)
            )
            _avg_hints = (
                self.stats["total_hint_latency_ms"] / max(self.stats["questions_detected"], 1)
                if self.stats["questions_detected"] > 0 else 0
            )
            with open(session_dir / "summary.json", "w", encoding="utf-8") as f:
                json.dump({
                    "session_id": self.session_id,
                    "language": self.language,
                    "language_name": SUPPORTED_LANGUAGES.get(self.language, self.language),
                    "mode": self.mode,
                    "model": {"stt": DEEPGRAM_MODEL, "llm": CLAUDE_MODEL},
                    "stats": {
                        "utterances_processed": self.stats["utterances_processed"],
                        "questions_detected": self.stats["questions_detected"],
                        "avg_extraction_latency_ms": round(_avg_notes, 1),
                        "avg_hint_latency_ms": round(_avg_hints, 1),
                        "transcript_lines": len(self.full_transcript),
                        "notes_extracted": len(self.all_notes),
                        "hints_generated": len(self.all_hints),
                    },
                    "job_context": self.job_context[:500] if self.job_context else None,
                }, f, indent=2, ensure_ascii=False)

            logger.info(
                f"✅ Session SAVED to {session_dir} — "
                f"transcript: {len(self.full_transcript)} lines, "
                f"notes: {len(self.all_notes)}, "
                f"hints: {len(self.all_hints)}, "
                f"avg_notes_latency: {_avg_notes:.0f}ms, "
                f"avg_hints_latency: {_avg_hints:.0f}ms"
            )
            return session_dir
        except Exception as e:
            logger.error(f"Failed to save session: {e}")
            return None


# ============================================================
# WebSocket Endpoint
# ============================================================

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    global _active_session

    await ws.accept()
    logger.info("WebSocket connected")

    if _active_session and _active_session.is_listening:
        await ws.send_json({"type": "error", "message": "Another session is already active"})
        await ws.close()
        return

    session = Session(ws)
    _active_session = session

    try:
        while True:
            raw = await ws.receive()

            if "bytes" in raw:
                audio = raw["bytes"]
                if session.is_listening and session.stt.is_connected:
                    asyncio.create_task(session.stt.send_audio(audio))

            elif "text" in raw:
                try:
                    msg = json.loads(raw["text"])
                except json.JSONDecodeError:
                    continue

                msg_type = msg.get("type", "")

                if msg_type == "start":
                    req_lang = msg.get("language", "").strip().lower()
                    if req_lang and req_lang in SUPPORTED_LANGUAGES:
                        session.language = req_lang
                        session.stt_config.language = req_lang
                        session.stats["language"] = req_lang

                    req_mode = msg.get("mode", "").strip().lower()
                    if req_mode in ("interviewer", "candidate", "both"):
                        session.mode = req_mode
                        session.stats["mode"] = req_mode
                        logger.info(f"Mode: {req_mode}")

                    ctx = msg.get("job_context", "")
                    if ctx:
                        session.job_context = ctx
                        session.extractor.set_job_context(ctx)
                        session.hinter.set_job_context(ctx)

                    try:
                        await session.start()
                    except Exception as e:
                        logger.error(f"Start failed: {e}")
                        await session.send({
                            "type": "error",
                            "message": f"Failed to start transcription: {e}",
                        })
                        _active_session = None
                        return

                elif msg_type == "stop":
                    await session.stop()

                elif msg_type == "set_context":
                    ctx = msg.get("job_context", "")
                    session.job_context = ctx
                    session.extractor.set_job_context(ctx)
                    session.hinter.set_job_context(ctx)
                    await session.send({"type": "context_set", "length": len(ctx)})

                elif msg_type == "set_language":
                    lang = msg.get("language", "").strip().lower()
                    if lang in SUPPORTED_LANGUAGES:
                        session.language = lang
                        session.stt_config.language = lang
                        session.stats["language"] = lang
                        await session.send({
                            "type": "language_set",
                            "language": lang,
                            "language_name": SUPPORTED_LANGUAGES[lang],
                        })

                elif msg_type == "set_mode":
                    mode = msg.get("mode", "").strip().lower()
                    if mode in ("interviewer", "candidate", "both"):
                        session.mode = mode
                        session.stats["mode"] = mode
                        logger.info(f"Mode changed to: {mode}")
                        await session.send({
                            "type": "mode_set",
                            "mode": mode,
                        })

                elif msg_type == "pause":
                    session.is_listening = False
                    await session.send({"type": "status", "state": "paused"})

                elif msg_type == "resume":
                    session.is_listening = True
                    await session.send({"type": "status", "state": "listening"})

                elif msg_type == "ping":
                    await session.send({"type": "pong", "ts": time.time()})

    except WebSocketDisconnect:
        logger.info("WebSocket disconnected")
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
    finally:
        try:
            await session.stop()
        except Exception as e:
            logger.error(f"Cleanup error: {e}")
        _active_session = None


# ============================================================
# Knowledge Base HTTP Endpoints
# ============================================================

@app.get("/kb/stats")
async def kb_stats():
    """Get knowledge base statistics."""
    return get_kb().get_stats()


@app.post("/kb/ingest-file")
async def kb_ingest_file(file: UploadFile = File(...)):
    """Upload and ingest a single file into the knowledge base."""
    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    file_path = DOCUMENTS_DIR / file.filename

    content = await file.read()
    file_path.write_bytes(content)

    # Ingest
    kb = get_kb()
    chunks = kb.ingest_file(str(file_path))
    diagnostic = kb.get_diagnostic()

    return {
        "filename": file.filename,
        "chunks_added": chunks,
        "diagnostic": diagnostic,
        "kb_stats": kb.get_stats(),
    }


@app.post("/kb/ingest-directory")
async def kb_ingest_directory():
    """Ingest all files from the documents/ directory."""
    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    results = get_kb().ingest_directory(str(DOCUMENTS_DIR))
    return {
        "results": results,
        "kb_stats": get_kb().get_stats(),
    }


@app.post("/kb/clear")
async def kb_clear():
    """Clear the knowledge base."""
    get_kb().clear()
    return {"status": "cleared", "kb_stats": get_kb().get_stats()}


# ============================================================
# HTTP Endpoints
# ============================================================

@app.get("/context")
async def get_context():
    """Get the persisted job context (survives sessions)."""
    ctx_file = Path(__file__).resolve().parent.parent / ".job_context.txt"
    if ctx_file.exists():
        return {"job_context": ctx_file.read_text(encoding="utf-8")}
    return {"job_context": ""}


@app.get("/roles")
async def list_roles():
    """Return all predefined finance interview role presets."""
    return {"roles": get_all_roles()}


@app.get("/roles/{role_id}")
async def get_role(role_id: str):
    """Return the full context for a specific role preset."""
    ctx = get_role_context(role_id)
    if not ctx:
        return {"error": f"Role not found: {role_id}"}
    return {"role_id": role_id, "job_context": ctx}


@app.post("/context")
async def save_context(data: dict):
    """Persist job context to disk (survives server restarts and works pre-recording)."""
    ctx = data.get("job_context", "")
    ctx_file = Path(__file__).resolve().parent.parent / ".job_context.txt"
    ctx_file.write_text(ctx, encoding="utf-8")
    # If a session is active, push context to it
    global _active_session
    if _active_session:
        _active_session.job_context = ctx
        _active_session.extractor.set_job_context(ctx)
        _active_session.hinter.set_job_context(ctx)
    return {"status": "saved", "length": len(ctx)}


@app.post("/test-hint")
async def test_hint(data: dict):
    """
    Test endpoint: manually fire a fake question to verify backend→frontend hints pipeline.
    Send: {"question": "Walk me through a DCF model", "mode": "candidate"}
    If this works but live questions don't → the issue is in detection, not the hints pipeline.
    """
    global _active_session
    question = data.get("question", "Walk me through a DCF model")
    mode = data.get("mode", "candidate")

    if not _active_session or not _active_session.is_listening:
        # Create a temporary session for testing without live audio
        logger.info(f"Test hint requested but no active session — sending direct response")
        return {
            "status": "no_active_session",
            "hint": "No active recording session. Start a session first, then test.",
        }

    session = _active_session
    utterance_id = f"test_{int(time.time())}"

    # Run the full hints pipeline with the test question
    logger.info(f"TEST-HINT: firing pipeline for \"{question[:60]}...\"")
    try:
        answer = await session.hinter.generate_answer(question)
        hint_event = {
            "type": "hint",
            "question": question,
            "answer": answer,
        }
        await session.send(hint_event)
        return {
            "status": "sent",
            "utterance_id": utterance_id,
            "question": question[:200],
            "answer": answer,
        }
    except Exception as e:
        logger.error(f"TEST-HINT failed: {type(e).__name__}: {e}")
        return {"status": "error", "error": f"{type(e).__name__}: {e}"}

    return {"status": "unknown_error"}


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "deepgram_configured": bool(DEEPGRAM_API_KEY),
        "anthropic_configured": bool(ANTHROPIC_API_KEY),
        "model": CLAUDE_MODEL,
        "stt_model": DEEPGRAM_MODEL,
        "endpointing_ms": ENDPOINTING_MS,
        "default_language": DEFAULT_LANGUAGE,
        "default_mode": DEFAULT_MODE,
        "supported_languages": SUPPORTED_LANGUAGES,
        "kb_stats": get_kb().get_stats(),
    }


@app.get("/sessions")
async def list_sessions():
    if not SESSIONS_DIR.exists():
        return {"sessions": []}
    sessions = []
    for d in sorted(SESSIONS_DIR.iterdir(), reverse=True):
        if d.is_dir():
            summary = d / "summary.json"
            info = {"id": d.name}
            if summary.exists():
                try:
                    info.update(json.loads(summary.open(encoding="utf-8")))
                except Exception:
                    pass
            sessions.append(info)
    return {"sessions": sessions}


@app.get("/")
async def root():
    path = Path(__file__).resolve().parent.parent / "frontend" / "index.html"
    return FileResponse(path)


# ---- Startup ----
@app.on_event("startup")
async def startup():
    if not DEEPGRAM_API_KEY:
        logger.critical("DEEPGRAM_API_KEY not set! Set it in .env file.")
    else:
        dg_masked = f"{DEEPGRAM_API_KEY[:4]}...{DEEPGRAM_API_KEY[-4:]}" if len(DEEPGRAM_API_KEY) > 8 else "***"
        logger.info(f"Deepgram API key: {dg_masked} ({len(DEEPGRAM_API_KEY)} chars)")
    if not ANTHROPIC_API_KEY:
        logger.critical("ANTHROPIC_API_KEY not set! Set it in .env file.")
    else:
        ant_masked = f"{ANTHROPIC_API_KEY[:8]}...{ANTHROPIC_API_KEY[-4:]}" if len(ANTHROPIC_API_KEY) > 12 else "***"
        logger.info(f"Anthropic API key: {ant_masked} ({len(ANTHROPIC_API_KEY)} chars)")

    SESSIONS_DIR.mkdir(parents=True, exist_ok=True)
    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)

    # Eager-init knowledge base so model downloads at startup, not on first request
    kb = get_kb()
    try:
        ok = kb._ensure_initialized()
        if not ok:
            logger.warning(f"KB init deferred: {kb._init_error}")
        else:
            stats = kb.get_stats()
            logger.info(f"KB ready: {stats['total_chunks']} chunks, "
                         f"{stats['unique_documents']} docs")
            # Auto-ingest documents/ if empty
            if stats["unique_documents"] == 0:
                result = kb.ingest_directory(str(DOCUMENTS_DIR))
                added = sum(v for v in result.values() if v > 0)
                if added:
                    logger.info(f"Auto-ingested {added} chunks from documents/")
    except Exception as e:
        logger.warning(f"KB startup: {e}")

    # Load persisted job context
    ctx_file = Path(__file__).resolve().parent.parent / ".job_context.txt"
    if ctx_file.exists():
        saved_ctx = ctx_file.read_text(encoding="utf-8").strip()
        if saved_ctx:
            logger.info(f"Loaded saved job context ({len(saved_ctx)} chars)")

    logger.info(f"Claude: {CLAUDE_MODEL} | Deepgram: {DEEPGRAM_MODEL}")
    logger.info(f"Languages: {list(SUPPORTED_LANGUAGES)} | Default mode: {DEFAULT_MODE}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.server:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        reload=True,
        log_level="info",
    )

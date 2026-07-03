"""
Deepgram streaming STT client — raw WebSocket API (no SDK dependency).

Latency-optimized defaults:
  - Nova-3 model, 300ms endpointing, interim results, diarization
  - Auto-reconnect on unexpected disconnect
  - Suppresses empty/duplicate interim results
"""

import asyncio
import json
import logging
import urllib.parse
from typing import Callable, Optional

import websockets
import websockets.asyncio.client
import websockets.exceptions

logger = logging.getLogger(__name__)

DEEPGRAM_WS_URL = "wss://api.deepgram.com/v1/listen"

LANGUAGE_MAP = {"en": "en", "pt": "pt-BR", "es": "es", "fr": "fr"}


class STTConfig:
    def __init__(
        self, api_key: str, model: str = "nova-3", language: str = "en",
        endpointing_ms: int = 300, interim_results: bool = True,
        diarize: bool = True, smart_format: bool = True,
        channels: int = 1, sample_rate: int = 16000,
        encoding: str = "linear16", utterance_end_ms: str = "3000",
    ):
        self.api_key = api_key; self.model = model; self.language = language
        self.endpointing_ms = endpointing_ms; self.interim_results = interim_results
        self.diarize = diarize; self.smart_format = smart_format
        self.channels = channels; self.sample_rate = sample_rate
        self.encoding = encoding; self.utterance_end_ms = utterance_end_ms

    def _deepgram_locale(self) -> str:
        return LANGUAGE_MAP.get(self.language, self.language)

    def build_url(self) -> str:
        params = {
            "model": self.model, "language": self._deepgram_locale(),
            "encoding": self.encoding, "sample_rate": str(self.sample_rate),
            "channels": str(self.channels),
            "interim_results": str(self.interim_results).lower(),
            "diarize": str(self.diarize).lower(),
            "smart_format": str(self.smart_format).lower(),
            "endpointing": str(self.endpointing_ms),
            "utterance_end_ms": self.utterance_end_ms,
        }
        return f"{DEEPGRAM_WS_URL}?{urllib.parse.urlencode(params)}"


class STTClient:
    """Manages a single Deepgram WebSocket streaming connection with auto-reconnect."""

    MAX_RECONNECT_ATTEMPTS = 3
    RECONNECT_DELAY = 2.0  # seconds

    def __init__(self, config: STTConfig):
        self.config = config
        self._ws = None
        self._on_transcript: Optional[Callable] = None
        self._on_utterance_end: Optional[Callable] = None
        self._on_error: Optional[Callable] = None
        self._on_speech_started: Optional[Callable] = None
        self._is_connected: bool = False
        self._receive_task: Optional[asyncio.Task] = None
        self._keepalive_task: Optional[asyncio.Task] = None
        # Track last-final text per speaker to suppress duplicates (Bug #1 fix)
        self._last_final_text: str = ""
        self._reconnect_count: int = 0

    @property
    def is_connected(self) -> bool:
        return self._is_connected

    async def connect(self, on_transcript, on_utterance_end, on_error, on_speech_started=None):
        self._on_transcript = on_transcript
        self._on_utterance_end = on_utterance_end
        self._on_error = on_error
        self._on_speech_started = on_speech_started
        logger.info("STTClient callbacks registered")

    async def start(self):
        if not self._on_transcript:
            raise RuntimeError("Must call connect() before start()")
        await self._connect_ws()

    async def _connect_ws(self):
        """Establish WebSocket to Deepgram with explicit timeout + API key diagnostic."""
        url = self.config.build_url()
        api_key = self.config.api_key
        key_masked = f"{api_key[:4]}...{api_key[-4:]}" if len(api_key) > 8 else f"{len(api_key)} chars"

        logger.info(
            f"Deepgram connect: model={self.config.model}, "
            f"lang={self.config.language}, endpointing={self.config.endpointing_ms}ms, "
            f"key={key_masked}"
        )

        last_error = None
        for attempt in range(1, 4):  # 3 attempts with 2s gaps (Bug #1 fix)
            if attempt > 1:
                logger.info(f"Deepgram retry {attempt}/3 in 2s...")
                await asyncio.sleep(2.0)

            try:
                # websockets v13+ uses 'additional_headers', v11 uses 'extra_headers'
                try:
                    self._ws = await asyncio.wait_for(
                        websockets.asyncio.client.connect(
                            url, additional_headers={"Authorization": f"Token {api_key}"},
                            ping_interval=20, ping_timeout=10, max_size=2**24,
                            open_timeout=15,  # Bug #1 fix: explicit handshake timeout
                        ),
                        timeout=20.0,  # Overall timeout including DNS + TLS + handshake
                    )
                except TypeError:
                    # Fallback for older websockets (no open_timeout param)
                    self._ws = await asyncio.wait_for(
                        websockets.asyncio.client.connect(
                            url, extra_headers={"Authorization": f"Token {api_key}"},
                            ping_interval=20, ping_timeout=10, max_size=2**24,
                        ),
                        timeout=20.0,
                    )

                self._is_connected = True
                self._reconnect_count = 0
                logger.info(f"Deepgram connected (attempt {attempt})")

                self._receive_task = asyncio.create_task(self._receive_loop())
                self._keepalive_task = asyncio.create_task(self._keepalive_loop())
                return  # Success — exit retry loop

            except asyncio.TimeoutError:
                last_error = "timed out during opening handshake (20s)"
                logger.warning(f"Deepgram attempt {attempt}: {last_error}")
            except websockets.exceptions.InvalidURI as e:
                last_error = f"invalid URI: {e}"
                logger.error(f"Deepgram attempt {attempt}: {last_error}")
                break  # Don't retry on URL errors
            except websockets.exceptions.InvalidHandshake as e:
                last_error = f"handshake rejected (HTTP {e.response.status_code if hasattr(e, 'response') else '?'}): {e}"
                logger.warning(f"Deepgram attempt {attempt}: {last_error}")
            except Exception as e:
                last_error = f"{type(e).__name__}: {e}"
                logger.warning(f"Deepgram attempt {attempt}: {last_error}")

        # All retries exhausted
        self._is_connected = False
        logger.error(
            f"Deepgram connection FAILED after 3 attempts. "
            f"Last error: {last_error}. "
            f"Check: (1) API key is valid at https://console.deepgram.com, "
            f"(2) firewall/proxy allows wss://api.deepgram.com:443, "
            f"(3) model '{self.config.model}' exists for your plan"
        )
        raise RuntimeError(f"Deepgram connection failed after 3 attempts: {last_error}")

    async def send_audio(self, audio_bytes: bytes):
        if self._ws and self._is_connected:
            try:
                await self._ws.send(audio_bytes)
            except websockets.exceptions.ConnectionClosed:
                logger.warning("Deepgram WS closed during send")
                self._is_connected = False
            except Exception as e:
                logger.error(f"Send error: {e}")

    async def finish(self):
        if self._ws and self._is_connected:
            logger.info("Sending CloseStream")
            try:
                await self._ws.send(json.dumps({"type": "CloseStream"}))
                await asyncio.sleep(0.3)
            except Exception:
                pass

    async def disconnect(self):
        self._is_connected = False
        for t in [self._keepalive_task, self._receive_task]:
            if t: t.cancel()
            try: await t
            except (asyncio.CancelledError, Exception): pass
        self._keepalive_task = self._receive_task = None
        if self._ws:
            try: await self._ws.close()
            except Exception: pass
            self._ws = None
        logger.info("Deepgram disconnected")

    # ---- Receive ----

    async def _receive_loop(self):
        """Read messages from Deepgram. Attempts reconnect on unexpected close."""
        while self._is_connected and self._ws:
            try:
                raw = await self._ws.recv()
            except websockets.exceptions.ConnectionClosed as e:
                logger.warning(f"Deepgram closed: {e}")
                self._is_connected = False
                await self._try_reconnect()
                break
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Receive error: {e}")
                if self._on_error:
                    await self._on_error(str(e))
                continue

            if isinstance(raw, str):
                try:
                    await self._dispatch(json.loads(raw))
                except json.JSONDecodeError:
                    logger.warning(f"Bad JSON: {raw[:100]}")
            else:
                logger.warning(f"Unexpected binary from Deepgram ({len(raw)}B)")

    async def _try_reconnect(self):
        """Attempt to re-establish the Deepgram connection."""
        if self._reconnect_count >= self.MAX_RECONNECT_ATTEMPTS:
            logger.error(f"Max reconnect attempts ({self.MAX_RECONNECT_ATTEMPTS}) reached")
            if self._on_error:
                await self._on_error("Deepgram connection lost — max retries exceeded")
            return

        self._reconnect_count += 1
        logger.info(f"Reconnecting to Deepgram (attempt {self._reconnect_count}/{self.MAX_RECONNECT_ATTEMPTS})...")
        await asyncio.sleep(self.RECONNECT_DELAY)

        try:
            # Clean up old tasks
            if self._keepalive_task:
                self._keepalive_task.cancel()
            if self._receive_task:
                self._receive_task.cancel()

            # Reconnect
            await self._connect_ws()
            logger.info("Reconnected to Deepgram")
        except Exception as e:
            logger.error(f"Reconnect failed: {e}")
            if self._on_error:
                await self._on_error(f"Deepgram reconnect failed: {e}")

    async def _dispatch(self, msg: dict):
        t = msg.get("type", "")
        if t == "Results":
            await self._handle_results(msg)
        elif t == "UtteranceEnd":
            await self._handle_utterance_end(msg)
        elif t == "SpeechStarted":
            await self._handle_speech_started(msg)
        elif t == "Metadata":
            mi = msg.get("metadata", {}).get("model_info", {})
            logger.info(f"Deepgram model: {mi.get('name', '?')}")
        elif t == "Error":
            err = msg.get("message", str(msg))
            logger.error(f"Deepgram error: {err}")
            if self._on_error:
                await self._on_error(err)

    @staticmethod
    def _safe_multiply(value, factor: float = 1000.0) -> float:
        return 0.0 if value is None else float(value) * factor

    async def _handle_results(self, msg: dict):
        """Parse Results — forward non-empty text only (Bug #1 fix)."""
        try:
            channel = msg.get("channel", {})
            alternatives = channel.get("alternatives", [])
            if not alternatives:
                return
            alt = alternatives[0]
            text = (alt.get("transcript") or "").strip()
            is_final = msg.get("is_final", False)

            # --- Bug #1 fix: suppress empty transcripts ---
            if not text:
                return  # Never send empty text to frontend

            # --- Bug #1 fix: suppress duplicate final === last final ---
            if is_final and text == self._last_final_text:
                return
            if is_final:
                self._last_final_text = text

            words = alt.get("words", [])
            speaker = "Speaker 0"
            if words:
                ws = words[0].get("speaker")
                if ws is not None:
                    speaker = f"Speaker {ws}"

            start_ms = self._safe_multiply(words[0].get("start")) if words else 0.0
            end_ms = self._safe_multiply(words[-1].get("end")) if words else 0.0

            if self._on_transcript:
                await self._on_transcript({
                    "text": text,
                    "is_final": is_final,
                    "speaker": speaker,
                    "confidence": alt.get("confidence") or 0.0,
                    "start_ms": start_ms,
                    "end_ms": end_ms,
                    "duration_ms": end_ms - start_ms,
                    "word_count": len(words),
                })
        except Exception as e:
            logger.error(f"Results parse error: {e}")

    async def _handle_utterance_end(self, msg: dict):
        try:
            channel = msg.get("channel", {})
            alt = (channel.get("alternatives") or [None])[0]
            if not alt:
                return
            text = (alt.get("transcript") or "").strip()
            if not text:
                return

            words = alt.get("words", [])
            start_ms = self._safe_multiply(words[0].get("start")) if words else 0.0
            end_ms = self._safe_multiply(words[-1].get("end")) if words else 0.0

            logger.info(f"Utterance end: {len(text)} chars, {start_ms:.0f}-{end_ms:.0f}ms")

            if self._on_utterance_end:
                await self._on_utterance_end({
                    "text": text,
                    "start_ms": start_ms,
                    "end_ms": end_ms,
                    "duration_ms": end_ms - start_ms,
                })
        except Exception as e:
            logger.error(f"UtteranceEnd error: {e}")

    async def _handle_speech_started(self, msg: dict):
        if self._on_speech_started:
            await self._on_speech_started(msg)

    async def _keepalive_loop(self, interval: float = 5.0):
        while self._is_connected and self._ws:
            try:
                await self._ws.send(json.dumps({"type": "KeepAlive"}))
            except Exception:
                pass
            await asyncio.sleep(interval)

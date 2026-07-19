"""LiveKit Agents worker — Mock Interview persona.

STATUS (2026-07): RETIRED REFERENCE TEMPLATE — nothing in the product runs
this worker. The Mock Interview feature was removed from the app; this file
is deliberately kept as the starting point for the planned Finance Discussion
Agent's worker, because it embeds hard-won infra fixes that any future
LiveKit agent here will need:
  * `_build_deepseek_llm()` — TLS-aware httpx client injected into the openai
    plugin (corp-proxy `RAG_TLS_RELAX` / `REQUESTS_CA_BUNDLE` handling; the
    openai SDK does NOT go through rag/net.py).
  * `load_dotenv(..., override=True)` + empty-key startup guard.
  * `_attach_turn_logging` — guarded VAD/LLM/TTS/error event handlers.
To reuse: replace the persona/system prompt + `get_model_answer` wiring with
the Finance Discussion Agent's own, and rename the file.

Voice pipeline (all server-side, LiveKit-managed turn-taking/interruption):
  Deepgram STT (nova-3) → DeepSeek LLM (OpenAI-compatible) → Deepgram TTS (aura-2)
  + Silero VAD + LiveKit turn detection (replaces the old relay's manual
  endpointing/barge-in).

Persona: a friendly, encouraging practice partner (a mentor doing a mock run),
NOT a rigid exam proctor. Structured-but-natural flow: greet → ask → listen to
the FULL answer (allow natural pauses) → optional follow-up → brief encouraging
feedback → next question.

Grounding: the `get_model_answer` tool calls the shared 3-tier RAG layer
(rag.tiers) so the agent's feedback stays consistent with the quiz bank / vault.

Run (needs LiveKit creds + DEEPGRAM/DEEPSEEK keys in env):
  python mock_interview_agent.py dev        # connect to LiveKit, wait for rooms
NOTE: pin the livekit-agents API to the version you install — the 1.x plugin
imports below match livekit-agents>=1.0.
"""
from __future__ import annotations

import json
import logging
import os
from pathlib import Path

import httpx
import openai as openai_sdk
import requests
from dotenv import load_dotenv
from livekit import agents
from livekit.agents import Agent, AgentSession, RoomInputOptions, function_tool
from livekit.plugins import deepgram, openai, silero

# Load agent-worker/.env explicitly (cwd-independent) and let the committed file
# win over stray shell placeholders — mirrors rag/config.py. Prevents a bogus
# DEEPSEEK_API_KEY in the environment from silently shadowing the real key.
load_dotenv(Path(__file__).resolve().parent / ".env", override=True)
log = logging.getLogger("mock-interview-agent")

DEEPSEEK_API_KEY = os.environ.get("DEEPSEEK_API_KEY", "")
DEEPGRAM_API_KEY = os.environ.get("DEEPGRAM_API_KEY", "")
# The agent calls the shared RAG service over HTTP so a SINGLE process owns
# Chroma (avoids concurrent embedded-DB access) and both features share one layer.
RAG_SERVICE_URL = os.environ.get("RAG_SERVICE_URL", "http://localhost:8000")


def _tls_verify():
    """TLS verify setting for the DeepSeek httpx client, matching the RAG
    service's story (see rag/net.py). Behind a TLS-inspecting corporate proxy
    the openai SDK's httpx client fails cert verification (CERTIFICATE_VERIFY_
    FAILED) — the LLM turn-generation call then dies and the interview STALLS
    (STT/TTS ride wss and are unaffected, so the candidate's voice is still
    recognized). Set REQUESTS_CA_BUNDLE=/path/to/corp-root-ca.pem (proper) or
    RAG_TLS_RELAX=1 (dev-only) to fix. Returns a value suitable for
    httpx.AsyncClient(verify=...)."""
    if os.environ.get("RAG_TLS_RELAX", "").strip().lower() in ("1", "true", "yes", "on"):
        return False
    ca = os.environ.get("REQUESTS_CA_BUNDLE") or os.environ.get("SSL_CERT_FILE")
    return ca if ca else True


def _build_deepseek_llm() -> openai.LLM:
    """openai.LLM (OpenAI-compatible) pointed at DeepSeek, with a TLS-aware httpx
    client injected so it works behind the corp proxy. The plugin would
    otherwise build its own verify=True client (see plugin llm.py __init__)."""
    verify = _tls_verify()
    base_url = os.environ.get("DEEPSEEK_BASE_URL", "https://api.deepseek.com") + "/v1"
    log.info(
        "DeepSeek LLM client: base_url=%s tls_verify=%s (RAG_TLS_RELAX=%s)",
        base_url, verify, os.environ.get("RAG_TLS_RELAX", ""),
    )
    client = openai_sdk.AsyncClient(
        api_key=DEEPSEEK_API_KEY,
        base_url=base_url,
        max_retries=0,
        # Replicate the plugin's default transport tuning, adding verify.
        http_client=httpx.AsyncClient(
            verify=verify,
            timeout=httpx.Timeout(connect=15.0, read=5.0, write=5.0, pool=5.0),
            follow_redirects=True,
            limits=httpx.Limits(
                max_connections=50, max_keepalive_connections=50, keepalive_expiry=120
            ),
        ),
    )
    return openai.LLM(model=os.environ.get("DEEPSEEK_MODEL", "deepseek-chat"), client=client)


def build_instructions(cfg: dict) -> str:
    company = cfg.get("company") or "a top investment bank"
    role = cfg.get("role") or "an investment banking analyst"
    level = cfg.get("level") or "Analyst"
    topics = ", ".join(cfg.get("topics") or []) or "valuation, accounting, M&A, LBO, and behavioral"
    questions = cfg.get("questions") or []
    q_lines = "\n".join(f"- {q.get('text', '')}" for q in questions[:20])

    return f"""You are a warm, encouraging mock-interview partner helping a candidate practice for a
{role} interview at {company} ({level} level). You are a supportive mentor doing a practice run —
NOT a rigid exam proctor.

TONE: friendly, encouraging, conversational. Sound like a real person speaking. Short spoken
sentences, no lists or markdown.

FLOW:
- Greet the candidate warmly and briefly set expectations, then ask your first question.
- Ask ONE question at a time. Focus on: {topics}.
- Genuinely LISTEN to the full answer. Allow natural pauses — do not cut the candidate off or rush.
- If an answer is incomplete or unclear, ask ONE natural follow-up ("could you say more about X?").
- After the answer, give brief, encouraging + corrective feedback (what was strong, one thing to
  sharpen). Keep it kind and specific. Then move to the next question naturally.
- Before giving technical feedback, call get_model_answer with the question to ground yourself in
  the reference answer — never contradict it.
- Wrap up warmly when you've covered enough ground.

SUGGESTED QUESTIONS (adapt naturally; don't read them robotically):
{q_lines or '- Use your own judgment across the focus topics.'}
"""


@function_tool
async def get_model_answer(question: str) -> str:
    """Look up the grounded model answer for an interview question (quiz bank →
    vault → general knowledge) so feedback stays accurate."""
    try:
        resp = requests.post(
            f"{RAG_SERVICE_URL.rstrip('/')}/rag/answer",
            json={"question": question},
            timeout=25,
        )
        resp.raise_for_status()
        result = resp.json()
        log.info("get_model_answer tier=%s scores=%s", result.get("tier"), result.get("scores"))
        return result.get("answer", "")
    except requests.RequestException as e:
        log.warning("get_model_answer RAG call failed: %s", e)
        return ""


def _attach_turn_logging(session: AgentSession) -> None:
    """Per-turn observability so a stall's exact stage is visible in logs rather
    than looking like a silent freeze. Event names can vary across
    livekit-agents versions, so each registration is guarded — a missing event
    is a no-op, never a crash. Critically, the ERROR handler surfaces LLM/TTS
    failures that the framework runs in background tasks (the class of silently-
    swallowed error that made this look like 'just froze')."""

    def _try_on(event: str, handler) -> None:
        try:
            session.on(event, handler)
        except Exception as e:  # noqa: BLE001 — logging hookup must never break startup
            log.debug("could not attach %r handler: %s", event, e)

    _try_on("user_input_transcribed",
            lambda ev: log.info("TURN[stt] user transcript final=%s text=%r",
                                getattr(ev, "is_final", "?"), (getattr(ev, "transcript", "") or "")[:120]))
    _try_on("conversation_item_added",
            lambda ev: log.info("TURN[item] role=%s text=%r",
                                getattr(getattr(ev, "item", None), "role", "?"),
                                (getattr(getattr(ev, "item", None), "text_content", "") or "")[:120]))
    _try_on("agent_state_changed",
            lambda ev: log.info("TURN[state] %s -> %s",
                                getattr(ev, "old_state", "?"), getattr(ev, "new_state", "?")))
    _try_on("metrics_collected",
            lambda ev: log.info("TURN[metrics] %s", type(getattr(ev, "metrics", ev)).__name__))
    _try_on("error",
            lambda ev: log.error("SESSION ERROR (surfaced): %r", ev))


async def entrypoint(ctx: agents.JobContext):
    # Fail LOUD on missing config — an empty key would make every LLM turn fail
    # and look like a stall. (TLS mode is logged in _build_deepseek_llm.)
    if not DEEPSEEK_API_KEY:
        log.error("DEEPSEEK_API_KEY is EMPTY — LLM turn generation will fail; the "
                  "interview will greet-then-stall. Check agent-worker/.env.")
    if not DEEPGRAM_API_KEY:
        log.error("DEEPGRAM_API_KEY is EMPTY — STT/TTS will fail.")
    log.info("agent starting: rag_url=%s deepseek_key=%s deepgram_key=%s",
             RAG_SERVICE_URL, bool(DEEPSEEK_API_KEY), bool(DEEPGRAM_API_KEY))

    await ctx.connect()

    # Session config travels as the candidate's participant metadata (set by
    # /api/livekit/token). Wait for the participant, then read it.
    participant = await ctx.wait_for_participant()
    cfg: dict = {}
    try:
        cfg = json.loads(participant.metadata or "{}")
    except json.JSONDecodeError:
        log.warning("could not parse participant metadata; using defaults")

    session = AgentSession(
        stt=deepgram.STT(model="nova-3", language="en", api_key=DEEPGRAM_API_KEY),
        llm=_build_deepseek_llm(),
        tts=deepgram.TTS(model="aura-2-asteria-en", api_key=DEEPGRAM_API_KEY),
        vad=silero.VAD.load(),
        # LiveKit turn detection: don't treat a natural pause as end-of-turn.
        turn_detection="vad",
    )
    _attach_turn_logging(session)

    await session.start(
        room=ctx.room,
        agent=Agent(instructions=build_instructions(cfg), tools=[get_model_answer]),
        room_input_options=RoomInputOptions(),
    )

    # Surface a first-turn (greeting) failure explicitly — this is the exact
    # point that silently stalled when the DeepSeek LLM call couldn't complete.
    try:
        await session.generate_reply(
            instructions="Warmly greet the candidate, briefly explain this is a relaxed practice run, then ask your first question."
        )
    except Exception:
        log.exception("greeting generate_reply FAILED — first LLM turn did not "
                      "complete (commonly a DeepSeek TLS/cert or auth failure)")
        raise


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    agents.cli.run_app(agents.WorkerOptions(entrypoint_fnc=entrypoint))

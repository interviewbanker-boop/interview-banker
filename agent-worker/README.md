# InterviewBanker — Agent Worker & Shared RAG

Python service that powers the **shared 3-tier RAG** layer used by the AI
Assistant's "AI Interview Notes" (via the Next.js `/api/rag/answer` proxy).
Runs separately from the Next.js app (it can't live on Vercel serverless —
deploy to Railway/Render/Fly, or run locally).

> **Note (2026-07):** the Mock Interview feature was removed from the app.
> The RAG service below is LIVE infrastructure (the AI Assistant depends on
> it). `mock_interview_agent.py` is a RETIRED reference template kept for the
> planned Finance Discussion Agent — nothing runs it today.

## Components
- `rag/` — the shared 3-tier answer layer (single owner of Chroma):
  - Tier 1 quiz-bank match (`RAG_QUIZ_MATCH_THRESHOLD`, default 0.72) → pre-written answer, no LLM.
  - Tier 2 vault-grounded DeepSeek (`RAG_VAULT_RELEVANCE_FLOOR`, default 0.45, top-k `RAG_VAULT_TOP_K`).
  - Tier 3 ungrounded DeepSeek fallback.
  - Every call logs `tier=… quiz=… vault=…` for threshold tuning.
- `rag/service.py` — FastAPI: `POST /rag/answer {question}`, `GET /healthz`.
- `ingest/quiz_bank.py` — Collection A (quiz bank).
- `ingest/vault.py` — Collection B (Obsidian vault), **incremental**, inactive until `VAULT_PATH` is set.
- `mock_interview_agent.py` — retired LiveKit Agents worker reference (Deepgram STT/TTS, DeepSeek LLM,
  Silero VAD). Kept as the template for a future Finance Discussion Agent worker — see its docstring.

## Setup
```bash
cd agent-worker
python -m venv .venv && . .venv/Scripts/activate   # (Windows: .venv\Scripts\activate)
pip install -r requirements.txt

# .env (or export): keys reused from the app's .env.local
#   DEEPGRAM_API_KEY=...        DEEPSEEK_API_KEY=...
#   LIVEKIT_URL=wss://<proj>.livekit.cloud
#   LIVEKIT_API_KEY=...         LIVEKIT_API_SECRET=...
#   VAULT_PATH=                 # leave empty until the Obsidian vault has content
```

## Ingest the quiz bank (Collection A)
```bash
# 1. dump the TS question bank → JSON (from repo root)
node scripts/dump-quiz-bank.mjs
# 2. embed + load into Chroma
cd agent-worker && python -m ingest.quiz_bank
```

## Ingest the vault later (Collection B)
```bash
VAULT_PATH=/path/to/obsidian-vault python -m ingest.vault   # incremental; re-run on note changes
```

## Run
```bash
# RAG service (Next.js /api/rag/answer proxies here via RAG_SERVICE_URL)
uvicorn rag.service:app --host 0.0.0.0 --port 8000

# (retired reference only — not part of the product today)
# python mock_interview_agent.py dev   # dev: connects to LiveKit, waits for rooms
```
Or the RAG service via Docker: `docker compose up --build rag-service` (after creating `.env` + running the dump).

## Quick self-test (no LiveKit needed)
```bash
python -m ingest.quiz_bank
python - <<'PY'
from rag.tiers import answer_question
for q in ["Why do you want to work in investment banking?", "How do I fix a bike tire?"]:
    r = answer_question(q); print(r["tier"], r["scores"])
PY
```
Expect a paraphrase → `quiz-bank` (with a high `quiz` score), an off-topic question → `ungrounded`
(vault empty → Tier 2 skipped). Tune thresholds from the logged scores.

## Notes
- The RAG service is the ONLY process that opens Chroma (avoids embedded-DB lock conflicts); the
  agent reaches it over HTTP.
- Thresholds: 0.72/0.45 are calibrated for all-MiniLM-L6-v2 (paraphrases score ~0.37–0.82, not 0.90).

# Interview Notes — Real-Time AI Note Taker

Live speech-to-text + Claude-powered note extraction for interviews, HR reviews, and recruitment calls. Captures audio from browser tabs, microphone, or desktop system audio, transcribes in real time via Deepgram's WebSocket API (~247ms median latency), and extracts structured notes + follow-up suggestions with Claude Haiku 4.5.

> **Note:** Uses Deepgram's raw WebSocket streaming API (`wss://api.deepgram.com/v1/listen`) — no deepgram-sdk dependency. This avoids the SDK v7.x breaking change that removed the WebSocket streaming client.

## Architecture

```
Browser/Desktop ──WebSocket──▶ FastAPI Server ──▶ Deepgram WS API (STT)
                                    │
                                    ├──▶ Claude Haiku (Notes extraction)
                                    ├──▶ Claude Haiku (Follow-up suggestions)
                                    │         ↑ parallel calls (asyncio.gather)
                                    ▼
                              WebSocket ──▶ Frontend UI
```

**Key latency decisions:**
- Deepgram Nova-3 via raw WebSocket (no SDK overhead, ~247ms median TTFS)
- 300ms endpointing for fast utterance boundary detection
- Claude Haiku 4.5 (fastest Claude model, ~500ms typical response)
- Notes + follow-up extracted **in parallel** via `asyncio.gather`
- browser AudioWorklet for low-latency PCM capture (64-128ms chunks)
- Streaming LLM tokens → progressive UI rendering

## Quick Start

### 1. Install dependencies

```bash
cd interview-notes
pip install -r requirements.txt
```

### 2. Set API keys

```bash
cp .env.example .env
# Edit .env — add your Deepgram and Anthropic API keys
```

**Get keys:**
- Deepgram: https://console.deepgram.com (free tier: $200 credit)
- Anthropic: https://console.anthropic.com

### 3. Start the backend

```bash
python -m backend.server
```

Server starts at `http://localhost:8000`.

### 4. Open the frontend

Open `http://localhost:8000` in Chrome or Edge (required for AudioWorklet + getDisplayMedia).

### 5. Choose capture mode

| Mode | Use Case | How |
|------|----------|-----|
| **🖥 Tab** | Web-based meetings (Zoom web, Meet, Teams web) | Captures tab audio via `getDisplayMedia` |
| **🎤 Mic** | In-person meetings (laptop as dictaphone) | Captures microphone via `getUserMedia` |
| **🔊 Desktop** | Native meeting apps (Zoom desktop, Teams desktop) | Run `python backend/desktop_capture.py` |

### 6. Start recording

1. Optionally paste job description / context in Settings (⚙)
2. Click **▶ Start**
3. Grant audio capture permission when prompted
4. Live transcript appears in left panel
5. AI notes + follow-up suggestions appear in right panel

## Desktop Audio Capture

For native meeting apps (Zoom desktop, Teams desktop, etc.):

```bash
# List available devices
python backend/desktop_capture.py --list-devices

# Capture from auto-detected WASAPI loopback device
python backend/desktop_capture.py --server ws://localhost:8000/ws

# Capture from specific device
python backend/desktop_capture.py --device 3
```

On Windows, this uses WASAPI loopback to capture system audio output.

## Configuration

All settings in `.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `DEEPGRAM_API_KEY` | — | **Required** |
| `ANTHROPIC_API_KEY` | — | **Required** |
| `CLAUDE_MODEL` | `claude-haiku-4-5-20251001` | Fastest Claude. Swap to `claude-sonnet-4-6-20250514` for better notes (+300-500ms) |
| `DEEPGRAM_MODEL` | `nova-3` | Fastest STT. `nova-3-medical` for healthcare |
| `ENDPOINTING_MS` | `300` | Utterance end detection. Lower = faster notes but more cut-off risk |

## Latency Budget

| Stage | Latency |
|-------|---------|
| Audio chunk to STT | 50-100ms |
| STT partial output | 90-250ms (Deepgram Nova-3) |
| Utterance endpointing | 300ms (configurable) |
| Claude extraction (first token) | ~200-400ms (Haiku 4.5) |
| Claude extraction (full) | ~500-1000ms |
| **Total: speech end → first note** | **~600ms-1.4s** |
| **Total: speech end → complete notes** | **~1.0s-2.0s** |

## Project Structure

```
interview-notes/
├── backend/
│   ├── __init__.py
│   ├── server.py           # FastAPI + WebSocket server
│   ├── stt_client.py       # Deepgram streaming STT
│   ├── extractor.py        # Claude note extraction
│   └── desktop_capture.py  # Windows WASAPI system audio capture
├── frontend/
│   └── index.html          # Single-page app (no build step)
├── .env.example
├── requirements.txt
└── README.md
```

## Limitations (MVP)

- Single-user prototype (one active session at a time)
- English-only (Deepgram Nova-3 supports 30+ languages; change `language` in config)
- Browser audio capture requires Chrome/Edge (AudioWorklet + getDisplayMedia)
- Desktop capture requires Windows (WASAPI loopback)
- No persistent storage — notes exist only during the session
- No authentication / multi-tenant support

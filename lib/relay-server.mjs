// ============================================================
// WebSocket Relay Server — shared module
// Attaches to any existing HTTP(S) server to provide:
//   browser audio → Deepgram STT → live transcripts → browser
//
// This is a PURE TRANSCRIPTION relay. It serves the AI Interview
// Assistant (AssistantLiveCoach dual-stream client), which opens
// sockets purely for real-time STT. The old conversational
// STT→LLM→TTS voice-agent path (used by the retired Mock Interview
// relay client) was removed 2026-07 along with the feature; clients
// may still send `transcribeOnly` in start/init messages and it is
// accepted for compatibility, but transcription-only is now the
// only behavior.
//
// Used by both the standard dev server and the HTTPS dev server,
// so the relay always runs on the same port as the main app.
// No separate process or port needed.
// ============================================================

import { WebSocketServer, WebSocket as WsClient } from "ws";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Environment ──────────────────────────────────────────────
function loadEnv() {
  const env = {};
  try {
    const filePath = resolve(__dirname, "..", ".env.local");
    for (const line of readFileSync(filePath, "utf-8").split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const idx = t.indexOf("=");
      if (idx === -1) continue;
      const k = t.slice(0, idx).trim();
      let v = t.slice(idx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      env[k] = v;
    }
  } catch { /* optional */ }
  Object.assign(env, process.env);
  return env;
}

const ENV = loadEnv();
const DG_KEY = ENV.DEEPGRAM_API_KEY || ENV.NEXT_PUBLIC_DEEPGRAM_API_KEY || "";
// Reported by /api/relay-health for the client's capability check
// (AI hints are served by Next API routes, not by this relay).
const DS_KEY = ENV.DEEPSEEK_API_KEY || "";

// ── State constants ──────────────────────────────────────────
const State = Object.freeze({
  IDLE: "idle",
  LISTENING: "listening",
  ENDED: "ended",
});

// ── Export: attach relay WebSocket to an existing HTTP server ─
export function attachRelayServer(httpServer) {
  // Use noServer mode — we handle the upgrade event MANUALLY so we only
  // intercept /ws and leave everything else (especially Turbopack HMR at
  // /_next/webpack-hmr) untouched. Passing {server} to WebSocketServer
  // causes the ws library to capture the upgrade event and silently destroy
  // non-matching connections, which breaks Next.js dev-mode HMR → client
  // runtime fails to init → useEffect never fires → infinite loading.
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (request, socket, head) => {
    const clientIp = socket.remoteAddress || "unknown";
    console.log(`[relay] upgrade event: url="${request.url}" host="${request.headers.host || "?"}" origin="${request.headers.origin || "?"}" from=${clientIp}`);
    try {
      const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
      if (url.pathname === "/ws") {
        console.log(`[relay] upgrade MATCH /ws — delegating to WebSocketServer`);
        wss.handleUpgrade(request, socket, head, (ws) => {
          console.log(`[relay] handleUpgrade callback — emitting connection`);
          wss.emit("connection", ws, request);
        });
        return;
      }
      console.log(`[relay] upgrade SKIP pathname="${url.pathname}" — not /ws, leaving for Next.js`);
      // For all other paths (/_next/webpack-hmr for Turbopack HMR, etc.),
      // do NOT touch the socket — let Next.js handle it internally.
    } catch (err) {
      console.error(`[relay] upgrade ERROR parsing URL:`, err.message);
      socket.destroy();
    }
  });

  // Health endpoint on the HTTP server (check via /api/relay-health)
  const origListeners = httpServer.listeners("request").slice();
  httpServer.removeAllListeners("request");
  httpServer.on("request", (req, res) => {
    if (req.url === "/api/relay-health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({
        status: "ok",
        deepgram_configured: !!DG_KEY,
        deepseek_configured: !!DS_KEY,
      }));
      return;
    }
    for (const listener of origListeners) {
      listener.call(httpServer, req, res);
    }
  });

  console.log(`[relay]   Attached to server (ws://localhost/ws) DG:${DG_KEY ? "✅" : "❌"}`);

  wss.on("connection", (clientWs, request) => {
    const sessionId = randomUUID();
    const shortId = sessionId.slice(0, 8);
    const clientInfo = request ? `${request.socket?.remoteAddress || "?"}` : "?";
    console.log(`[relay]   [+] session=${shortId} client=${clientInfo} (total=${wss.clients.size})`);

    let state = State.IDLE;
    let dgWs = null;
    let dgReady = false;
    let sampleRate = 24000;
    // Lifecycle counters (timestamps logged relative to session start).
    let audioBytesIn = 0;
    let audioChunksIn = 0;
    let transcriptsOut = 0;
    const sessionStart = Date.now();
    const ts = () => `+${Math.round((Date.now() - sessionStart) / 100) / 10}s`;
    const audioBuffer = [];
    // KeepAlive & Stall Watchdog
    let dgKeepAliveTimer = null;
    let dgStallWatchdog = null;
    let lastAudioSendTime = 0;
    let lastTranscriptTime = 0;
    // Tracks the last time NON-SILENT audio arrived. The client streams
    // continuous PCM (including silence), so lastAudioSendTime can't tell
    // "someone is talking" from "silent room." The stall watchdog uses this
    // so it never force-reconnects during genuine silence — which on the
    // Interviewer/tab stream is common (interviewer listening to the answer).
    let lastNonSilentAudioTime = 0;

    function send(json) {
      if (clientWs.readyState === 1) {
        try { clientWs.send(JSON.stringify(json)); } catch { /* disconnected */ }
      }
    }

    function setState(next) {
      const prev = state;
      state = next;
      if (prev !== next) console.log(`[relay]   [${shortId}] ${prev} → ${next}`);
      send({ type: "status", state: next });
    }

    // ── Deepgram STT ──────────────────────────────────────
    function connectDeepgramSTT() {
      if (!DG_KEY) {
        send({ type: "status", state: "error", message: "Deepgram API key missing" });
        return;
      }
      closeDeepgramSTT();

      const url = "wss://api.deepgram.com/v1/listen?" + new URLSearchParams({
        model: "nova-3", language: "en", encoding: "linear16",
        sample_rate: String(sampleRate), channels: "1",
        interim_results: "true", diarize: "true", smart_format: "true",
        punctuate: "true", endpointing: "600", utterance_end_ms: "1500",
      }).toString();

      console.log(`[relay]   [${shortId}] dg-stt connect sr=${sampleRate}`);
      dgWs = new WsClient(url, { headers: { Authorization: `Token ${DG_KEY}` } });

      let timedOut = false;
      const timeout = setTimeout(() => {
        if (!dgReady) { timedOut = true; console.error(`[relay]   [${shortId}] dg-stt timeout`); }
      }, 10000);

      dgWs.on("open", () => {
        clearTimeout(timeout);
        dgReady = true;
        lastAudioSendTime = Date.now();
        lastTranscriptTime = Date.now();
        lastNonSilentAudioTime = Date.now();
        console.log(`[relay]   [${shortId}] dg-stt open`);
        setState(State.LISTENING);
        if (audioBuffer.length > 0) {
          for (const chunk of audioBuffer) {
            if (dgWs && dgWs.readyState === 1) { try { dgWs.send(chunk); } catch { /* ignore */ } }
          }
          audioBuffer.length = 0;
        }
        // ── KeepAlive: send text frame every 4s during silence ──
        dgKeepAliveTimer = setInterval(() => {
          if (dgWs && dgWs.readyState === 1 && Date.now() - lastAudioSendTime > 3000) {
            try { dgWs.send(JSON.stringify({ type: "KeepAlive" })); } catch { /* ignore */ }
          }
        }, 4000);
        // ── Stall Watchdog: force-reconnect ONLY if audio IS flowing but
        // no transcript has arrived for 10s. Genuine silence (no audio sent
        // recently) is NOT a stall — don't reconnect in that case.
        dgStallWatchdog = setInterval(() => {
          const now = Date.now();
          // "Flowing" means recent NON-SILENT audio — otherwise a quiet room
          // (continuous silent PCM) would be mistaken for a stall and trigger
          // needless reconnects that clip the next spoken words.
          const audioIsFlowing = now - lastNonSilentAudioTime < 5000;
          const transcriptStale = now - lastTranscriptTime > 10000;
          if (dgReady && audioIsFlowing && transcriptStale) {
            console.warn(`[relay]   [${shortId}] dg-stt transcript stall (audio flowing but no transcript for ${Math.round((now - lastTranscriptTime)/1000)}s) — reconnecting`);
            send({ type: "transcript_stall", message: "Transcription stalled — reconnecting..." });
            connectDeepgramSTT();
          }
        }, 8000);
      });

      dgWs.on("message", (data) => {
        let msg;
        try { msg = JSON.parse(data.toString()); } catch { return; }
        if (msg.type === "Results") {
          const alt = msg.channel?.alternatives?.[0];
          if (!alt?.transcript) return;
          lastTranscriptTime = Date.now();
          const isFinal = msg.is_final || false;
          send({ type: "transcript", text: alt.transcript, is_final: isFinal, confidence: alt.confidence || 0 });
          if (isFinal && alt.transcript.trim()) {
            transcriptsOut++;
            if (transcriptsOut === 1 || transcriptsOut % 10 === 0) {
              console.log(`[relay]   [${shortId}] ${ts()} transcript #${transcriptsOut} (final)`);
            }
          }
        }
      });

      dgWs.on("error", (e) => console.error(`[relay]   [${shortId}] dg-stt error: ${e.message}`));
      dgWs.on("close", (code, reason) => {
        clearTimeout(timeout);
        if (dgKeepAliveTimer) { clearInterval(dgKeepAliveTimer); dgKeepAliveTimer = null; }
        if (dgStallWatchdog) { clearInterval(dgStallWatchdog); dgStallWatchdog = null; }
        dgReady = false; dgWs = null; audioBuffer.length = 0;
        if (!timedOut && code === 1011) {
          send({ type: "status", state: "error", message: "Deepgram STT internal error — reconnecting" });
        }
      });
    }

    function closeDeepgramSTT() {
      if (dgKeepAliveTimer) { clearInterval(dgKeepAliveTimer); dgKeepAliveTimer = null; }
      if (dgStallWatchdog) { clearInterval(dgStallWatchdog); dgStallWatchdog = null; }
      if (!dgWs) return;
      try { if (dgWs.readyState === 1) dgWs.send(JSON.stringify({ type: "CloseStream" })); } catch { /* ignore */ }
      const ws = dgWs;
      setTimeout(() => { if (ws.readyState === 1 || ws.readyState === 0) { try { ws.close(); } catch { /* ignore */ } } }, 200);
      dgReady = false; dgWs = null; audioBuffer.length = 0;
    }

    // ── Client message handler ────────────────────────────
    clientWs.on("message", (data) => {
      let msg = null;
      if (typeof data === "string" && data.length > 0 && data[0] === "{") {
        try { msg = JSON.parse(data); } catch { /* not JSON */ }
      } else if (Buffer.isBuffer(data) && data.length > 0 && data[0] === 0x7b) {
        try { msg = JSON.parse(data.toString("utf-8")); } catch { /* not JSON */ }
      } else if (data instanceof ArrayBuffer) {
        const view = new Uint8Array(data);
        if (view.length > 0 && view[0] === 0x7b) {
          try { msg = JSON.parse(new TextDecoder().decode(view)); } catch { /* not JSON */ }
        }
      }

      if (msg) {
        switch (msg.type) {
          case "init":
            // Session context / transcribeOnly accepted for compatibility —
            // the relay is transcription-only, so there is nothing to configure.
            break;
          case "start":
            sampleRate = msg.sampleRate || 24000;
            console.log(`[relay]   [${shortId}] ${ts()} start received sr=${sampleRate}`);
            closeDeepgramSTT();
            setState(State.IDLE); connectDeepgramSTT();
            break;
          case "stop":
            closeDeepgramSTT();
            setState(State.ENDED);
            send({ type: "session_ended", session_id: sessionId });
            break;
          case "resume":
            if (state === State.ENDED) { connectDeepgramSTT(); }
            break;
        }
        return;
      }

      // Binary audio data
      let len = 0;
      if (Buffer.isBuffer(data)) len = data.length;
      else if (data instanceof ArrayBuffer) len = data.byteLength;
      else if (ArrayBuffer.isView(data)) len = data.byteLength;
      if (len < 100) return;

      audioChunksIn++;
      audioBytesIn += len;
      if (audioChunksIn === 1 || audioChunksIn % 250 === 0) {
        console.log(`[relay]   [${shortId}] ${ts()} audio in: chunk #${audioChunksIn}, ${audioBytesIn} bytes total, dgReady=${dgReady}, state=${state}`);
      }

      // Cheap peak-amplitude check on the 16-bit PCM to distinguish speech
      // from silence. Sample ~64 points so this stays negligible per chunk.
      // On any error, assume non-silent so we never suppress genuine stall
      // detection.
      try {
        const buf = Buffer.isBuffer(data)
          ? data
          : Buffer.from(data instanceof ArrayBuffer ? data : data.buffer || data);
        let peak = 0;
        const step = Math.max(2, (buf.length >> 6) & ~1);
        for (let i = 0; i + 1 < buf.length; i += step) {
          const v = buf.readInt16LE(i);
          const a = v < 0 ? -v : v;
          if (a > peak) peak = a;
        }
        // ~1.5% of full scale (32767). Room tone stays under; speech exceeds it.
        if (peak > 500) lastNonSilentAudioTime = Date.now();
      } catch {
        lastNonSilentAudioTime = Date.now();
      }

      if (dgWs && dgReady && dgWs.readyState === 1) {
        try { dgWs.send(data); lastAudioSendTime = Date.now(); } catch { /* ignore */ }
      } else if (!dgReady && audioBuffer.length < 200) {
        audioBuffer.push(data);
      }
    });

    clientWs.on("close", (code, reason) => {
      console.log(`[relay]   [-] session=${shortId} (code=${code}) (remaining=${wss.clients.size - 1})`);
      if (dgKeepAliveTimer) { clearInterval(dgKeepAliveTimer); dgKeepAliveTimer = null; }
      if (dgStallWatchdog) { clearInterval(dgStallWatchdog); dgStallWatchdog = null; }
      closeDeepgramSTT();
      audioBuffer.length = 0;
    });

    clientWs.on("error", (err) => console.error(`[relay]   [${shortId}] ws error: ${err.message}`));
    send({ type: "status", state: State.IDLE });
  });

  return { wss, configured: !!DG_KEY };
}

#!/usr/bin/env node
// ============================================================
// InterviewBanker — Live Coach WebSocket Relay Server
// Bridges browser audio → Deepgram streaming STT → browser.
//
// Start:  node ws-relay-server.mjs
// Port:   3001 (configurable via LIVE_RELAY_PORT in .env.local)
//
// Dependencies: Node.js built-ins + next/dist/compiled/ws (no npm install needed)
// ============================================================

import { createServer } from "http";

// Load ws from Next.js bundled copy (no npm install required)
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { WebSocketServer, WebSocket: WsClient } = _require("next/dist/compiled/ws");

// Minimal .env.local parser (no dotenv dependency needed)
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
const __dirname = dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const env = {};
  try {
    const content = readFileSync(resolve(__dirname, ".env.local"), "utf-8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      env[key] = value;
    }
  } catch {}
  // Also check process.env
  for (const k of Object.keys(process.env)) {
    if (!env[k]) env[k] = process.env[k];
  }
  return env;
}

const ENV = loadEnv();
const PORT = parseInt(ENV.LIVE_RELAY_PORT || "3001", 10);
const DEEPGRAM_API_KEY = (ENV.DEEPGRAM_API_KEY || ENV.NEXT_PUBLIC_DEEPGRAM_API_KEY || "").trim();

const LANGUAGE_MAP = {
  en: "en", pt: "pt-BR", es: "es", fr: "fr",
};

console.log("=".repeat(60));
console.log("InterviewBanker — Live Coach WebSocket Relay");
console.log("=".repeat(60));
console.log(`Port: ${PORT}`);
console.log(`Deepgram key: ${DEEPGRAM_API_KEY ? `${DEEPGRAM_API_KEY.slice(0, 4)}...${DEEPGRAM_API_KEY.slice(-4)}` : "NOT SET — transcription will NOT work"}`);
console.log("=".repeat(60));

const server = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", deepgram_configured: !!DEEPGRAM_API_KEY }));
    return;
  }
  res.writeHead(404);
  res.end("Not found");
});

const wss = new WebSocketServer({ server });

wss.on("listening", () => {
  console.log(`\nRelay server listening on ws://localhost:${PORT}`);
  console.log("Waiting for Live Coach browser connections...\n");
});

wss.on("connection", (clientWs) => {
  console.log(`[client] Connected (${wss.clients.size} total)`);

  let deepgramWs = null;
  let isActive = false;
  let language = "en";
  let utteranceCount = 0;
  let keepaliveInterval = null;
  let lastFinalText = "";

  function send(msg) {
    if (clientWs.readyState === 1) {
      try { clientWs.send(JSON.stringify(msg)); } catch {}
    }
  }

  async function connectDeepgram() {
    if (!DEEPGRAM_API_KEY) {
      console.log("[deepgram] No API key — cannot connect");
      send({ type: "error", message: "Deepgram API key not configured. Set DEEPGRAM_API_KEY in .env.local" });
      send({ type: "status", state: "connected" });
      return;
    }

    const params = new URLSearchParams({
      model: "nova-3",
      language: LANGUAGE_MAP[language] || language,
      encoding: "linear16",
      sample_rate: "16000",
      channels: "1",
      interim_results: "true",
      diarize: "true",
      smart_format: "true",
      endpointing: "300",
      utterance_end_ms: "3000",
    });

    const url = `wss://api.deepgram.com/v1/listen?${params.toString()}`;
    console.log(`[deepgram] Connecting (lang=${language})...`);

    try {
      deepgramWs = new WsClient(url, {
        headers: { Authorization: `Token ${DEEPGRAM_API_KEY}` },
      });

      const timeout = setTimeout(() => {
        if (!isActive && deepgramWs && deepgramWs.readyState !== 1) {
          console.log("[deepgram] Connection timed out");
          send({ type: "error", message: "Deepgram connection timed out" });
          send({ type: "status", state: "connected" });
        }
      }, 15000);

      deepgramWs.on("open", () => {
        clearTimeout(timeout);
        console.log("[deepgram] Connected");
        isActive = true;
        send({ type: "status", state: "listening" });

        keepaliveInterval = setInterval(() => {
          if (deepgramWs && deepgramWs.readyState === 1) {
            try { deepgramWs.send(JSON.stringify({ type: "KeepAlive" })); } catch {}
          }
        }, 5000);
      });

      deepgramWs.on("message", (data) => {
        try {
          const msg = JSON.parse(data.toString());
          handleDeepgramMessage(msg);
        } catch {}
      });

      deepgramWs.on("error", (err) => {
        clearTimeout(timeout);
        console.error(`[deepgram] Error: ${err.message}`);
        send({ type: "error", message: `Deepgram: ${err.message}` });
      });

      deepgramWs.on("close", (code) => {
        clearTimeout(timeout);
        console.log(`[deepgram] Closed (code ${code})`);
        isActive = false;
        if (keepaliveInterval) { clearInterval(keepaliveInterval); keepaliveInterval = null; }
        deepgramWs = null;
      });
    } catch (err) {
      console.error(`[deepgram] Connection failed: ${err.message}`);
      send({ type: "error", message: `Deepgram connection failed: ${err.message}` });
      send({ type: "status", state: "connected" });
    }
  }

  function handleDeepgramMessage(msg) {
    const type = msg.type || "";

    if (type === "Results") {
      const channel = msg.channel || {};
      const alternatives = channel.alternatives || [];
      if (!alternatives.length) return;
      const alt = alternatives[0];
      const text = (alt.transcript || "").trim();
      const isFinal = msg.is_final || false;

      if (!text) return;
      if (isFinal && text === lastFinalText) return;
      if (isFinal) lastFinalText = text;

      const words = alt.words || [];
      let speaker = "Speaker 0";
      if (words.length && words[0].speaker !== undefined) {
        speaker = `Speaker ${words[0].speaker}`;
      }

      const startMs = words.length ? (words[0].start || 0) * 1000 : 0;
      const endMs = words.length ? (words[words.length - 1].end || 0) * 1000 : 0;

      send({
        type: "transcript",
        text,
        is_final: isFinal,
        speaker,
        confidence: alt.confidence || 0,
        start_ms: startMs,
        end_ms: endMs,
        duration_ms: endMs - startMs,
        word_count: words.length,
      });

      if (isFinal) {
        utteranceCount++;
        send({
          type: "utterance_end",
          utterance_id: `utt_${utteranceCount}`,
          text,
          start_ms: startMs,
          duration_ms: endMs - startMs,
          utterance_count: utteranceCount,
        });
      }
    } else if (type === "SpeechStarted") {
      send({ type: "speech_started" });
    } else if (type === "Metadata") {
      const mi = (msg.metadata || {}).model_info || {};
      console.log(`[deepgram] Model: ${mi.name || "unknown"}`);
    } else if (type === "Error") {
      console.error(`[deepgram] API: ${msg.message || msg}`);
      send({ type: "error", message: `Deepgram: ${msg.message || "Unknown"}` });
    }
  }

  async function disconnectDeepgram() {
    if (keepaliveInterval) { clearInterval(keepaliveInterval); keepaliveInterval = null; }
    if (deepgramWs && deepgramWs.readyState === 1) {
      try {
        deepgramWs.send(JSON.stringify({ type: "CloseStream" }));
        await new Promise(r => setTimeout(r, 300));
        deepgramWs.close();
      } catch {}
    }
    deepgramWs = null;
    isActive = false;
  }

  clientWs.on("message", async (data) => {
    // Binary = audio frame → forward to Deepgram
    if (Buffer.isBuffer(data) || data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
      if (deepgramWs && deepgramWs.readyState === 1 && isActive) {
        try { deepgramWs.send(data); } catch {}
      }
      return;
    }

    // Text = JSON command
    try {
      const msg = JSON.parse(data.toString());
      const msgType = msg.type || "";

      if (msgType === "start") {
        if (msg.language && LANGUAGE_MAP[msg.language]) {
          language = msg.language;
        }
        utteranceCount = 0;
        lastFinalText = "";
        console.log(`[client] Start (lang=${language})`);
        await connectDeepgram();
      } else if (msgType === "stop") {
        console.log(`[client] Stop (${utteranceCount} utterances)`);
        await disconnectDeepgram();
        send({ type: "status", state: "stopped" });
        send({
          type: "session_ended",
          stats: {
            utterances_processed: utteranceCount,
            language,
            language_name: LANGUAGE_MAP[language] || language,
          },
        });
      } else if (msgType === "set_language") {
        if (msg.language && LANGUAGE_MAP[msg.language]) {
          language = msg.language;
          console.log(`[client] Language changed: ${language}`);
          await disconnectDeepgram();
          await connectDeepgram();
        }
      } else if (msgType === "ping") {
        send({ type: "pong", ts: Date.now() });
      } else if (msgType === "pause") {
        isActive = false;
        send({ type: "status", state: "paused" });
      } else if (msgType === "resume") {
        isActive = true;
        send({ type: "status", state: "listening" });
      }
    } catch {}
  });

  clientWs.on("close", () => {
    console.log(`[client] Disconnected (${wss.clients.size - 1} remaining)`);
    disconnectDeepgram();
  });

  clientWs.on("error", (err) => {
    console.error(`[client] Error: ${err.message}`);
  });
});

server.on("error", (err) => {
  console.error(`[server] ${err.message}`);
});

process.on("SIGINT", () => {
  console.log("\nShutting down...");
  wss.close();
  server.close();
  process.exit(0);
});

server.listen(PORT, () => {
  console.log(`\n✅ Live Coach relay ready at ws://localhost:${PORT}\n`);
});

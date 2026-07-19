// End-to-end test: verify the full pipeline
// 1. Relay health check
// 2. Stream audio through relay → verify Deepgram responds
// 3. Verify DeepSeek hint API works

import WebSocket from "ws";
import { readFileSync } from "fs";

// Load env
const env = {};
try {
  readFileSync(".env.local", "utf8").split("\n").forEach(l => {
    const m = l.match(/^(\w+)=(.+)$/);
    if (m) env[m[1]] = m[2].trim();
  });
} catch {}

const DS_KEY = env.DEEPSEEK_API_KEY;
const DG_KEY = env.DEEPGRAM_API_KEY || env.NEXT_PUBLIC_DEEPGRAM_API_KEY;

console.log("=== E2E TEST ===\n");

// Test 1: Relay health
console.log("1. Relay health...");
const healthRes = await fetch("http://localhost:3001/health");
const health = await healthRes.json();
console.log("   " + (health.status === "ok" ? "✅" : "❌"), JSON.stringify(health));

// Test 2: DeepSeek hint API (simulates what the browser does)
console.log("\n2. DeepSeek hint API...");
const hintRes = await fetch("https://api.deepseek.com/v1/chat/completions", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${DS_KEY}` },
  body: JSON.stringify({
    model: "deepseek-chat", max_tokens: 200, temperature: 0.3,
    messages: [
      { role: "system", content: "You are an IB interviewer providing live answer hints. Be concise: 2-3 sentences, no preamble." },
      { role: "user", content: 'Interview question: "Walk me through a DCF valuation"\n\nProvide a concise answer hint (2-3 sentences, no preamble):' },
    ],
  }),
});
const hintData = await hintRes.json();
const hintText = hintData.choices?.[0]?.message?.content || "NO RESPONSE";
console.log("   " + (hintText.length > 10 ? "✅" : "❌"), "Hint:", hintText.slice(0, 100));

// Test 3: DeepSeek summary (simulates post-session)
console.log("\n3. DeepSeek session summary...");
const summaryRes = await fetch("https://api.deepseek.com/v1/chat/completions", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${DS_KEY}` },
  body: JSON.stringify({
    model: "deepseek-chat", max_tokens: 300, temperature: 0.5,
    messages: [
      { role: "system", content: "You are an interview coach. After each practice session, provide a concise performance summary with: 1) Overall assessment (1-2 sentences), 2) 2-3 strengths, 3) 2-3 areas to improve. Be specific and actionable." },
      { role: "user", content: "SESSION DEBRIEF:\nDuration: 5m 30s\nQuestions asked: 3\n\nQUESTIONS:\n1. Walk me through a DCF valuation\n2. What are the key drivers of IRR in an LBO?\n3. Why investment banking?\n\nHINTS:\nQ: Walk me through a DCF valuation\nA: Start with free cash flow projections...\n\nProvide a session performance summary:" },
    ],
  }),
});
const summaryData = await summaryRes.json();
const summaryText = summaryData.choices?.[0]?.message?.content || "NO RESPONSE";
console.log("   " + (summaryText.length > 20 ? "✅" : "❌"), "Summary:", summaryText.slice(0, 150));

// Test 4: Relay Deepgram (stream audio and check transcripts)
console.log("\n4. Relay → Deepgram transcript test...");
const ws = new WebSocket("ws://localhost:3001");
const result = await new Promise((resolve) => {
  let transcripts = [];
  ws.on("open", () => {
    ws.send(JSON.stringify({ type: "start", language: "en", sampleRate: 16000 }));
    // Send 3 seconds of 16kHz PCM audio (sine wave - won't transcribe but tests connectivity)
    const samples = 16000 * 3;
    const buf = Buffer.alloc(samples * 2);
    for (let i = 0; i < samples; i++) {
      const t = i / 16000;
      const freq = 200 + 100 * Math.sin(t * 2) + (i > samples * 0.5 ? 150 : 0);
      const val = Math.floor(Math.sin(2 * Math.PI * freq * t) * 12000 * (0.5 + 0.5 * Math.sin(t * 3)));
      buf.writeInt16LE(Math.max(-32768, Math.min(32767, val)), i * 2);
    }
    for (let i = 0; i < buf.length; i += 4096) ws.send(buf.slice(i, i + 4096));
    setTimeout(() => { ws.send(JSON.stringify({ type: "stop" })); }, 2000);
  });
  ws.on("message", (d) => {
    try {
      const m = JSON.parse(d.toString());
      if (m.type === "status") transcripts.push(`STATUS:${m.state}`);
      if (m.type === "transcript") transcripts.push(`TEXT:${m.text?.slice(0, 50)}`);
      if (m.type === "error") transcripts.push(`ERROR:${m.message}`);
    } catch {}
  });
  ws.on("close", () => resolve(transcripts));
  setTimeout(() => resolve(transcripts.concat(["TIMEOUT"])), 12000);
});

console.log("   " + (result.some(r => r.includes("listening")) ? "✅" : "❌"), "Events:", result.slice(0, 5).join(", "));

console.log("\n=== ALL TESTS COMPLETE ===");
process.exit(0);

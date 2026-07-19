// Post-removal verification sweep (run with dev server on :3000):
//   node scripts/test/mock-removal-check.mjs
// Checks: pages render without "Mock Interview" copy, new allowance numbers
// are present, /app/mock-interview 404s, relay health OK, RAG route alive.
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const log = (...a) => console.log("[check]", ...a);
let failures = 0;
const fail = (...a) => { failures++; console.error("[FAIL]", ...a); };

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const consoleErrors = {};
const pg = await ctx.newPage();
let currentPath = "";
pg.on("console", (m) => {
  if (m.type() === "error") (consoleErrors[currentPath] ||= []).push(m.text().slice(0, 200));
});

async function visit(path) {
  currentPath = path;
  const resp = await pg.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await pg.waitForTimeout(2500);
  const text = (await pg.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ");
  return { status: resp?.status() ?? 0, text };
}

// ── 1. The five sweep pages + dashboard: no Mock Interview copy ──
const NO_MOCK_PAGES = ["/", "/pricing", "/docs", "/get-started", "/app", "/app/subscription", "/app/interviews", "/app/ai-assistant"];
for (const p of NO_MOCK_PAGES) {
  const { status, text } = await visit(p);
  if (status >= 400) fail(`${p} returned HTTP ${status}`);
  else if (/mock.?interview/i.test(text)) fail(`${p} still renders "Mock Interview" copy`);
  else log(`${p} ✅ renders (HTTP ${status}), no Mock Interview copy`);
}

// ── 2. Allowance numbers on pricing surfaces ──
for (const p of ["/pricing", "/app/subscription", "/docs", "/get-started"]) {
  const { text } = await visit(p);
  const has1500 = /1,500 min|1,500 voice/i.test(text);
  const has500 = /500 min|500 voice/i.test(text);
  if (has1500 && has500) log(`${p} ✅ shows Premium 1,500 + Pro 500`);
  else fail(`${p} allowances wrong (1,500=${has1500}, 500=${has500})`);
  const staleNums = /50\/month|999\/month|5 hrs\/month|20 hrs\/month|10 hours voice|120 min|300 min/i.test(text);
  if (staleNums) fail(`${p} still shows an OLD allowance number`);
}

// ── 3. Removed routes 404 ──
for (const p of ["/app/mock-interview", "/mock-interview"]) {
  const { status, text } = await visit(p);
  const looks404 = status === 404 || /404|could not be found|page not found/i.test(text);
  if (looks404) log(`${p} ✅ 404s cleanly (HTTP ${status})`);
  else fail(`${p} did NOT 404 (HTTP ${status})`);
}

// ── 4. Shared infra still alive ──
const health = await fetch(`${BASE}/api/relay-health`).then(r => r.json()).catch(e => ({ err: e.message }));
if (health.status === "ok" && health.deepgram_configured) log(`relay health ✅`, JSON.stringify(health));
else fail("relay health BAD:", JSON.stringify(health));

const rag = await fetch(`${BASE}/api/rag/answer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: "ping" }) });
if ([400, 401, 403].includes(rag.status)) log(`/api/rag/answer ✅ alive (rejects anon with ${rag.status})`);
else if (rag.status === 404) fail("/api/rag/answer is GONE (404) — shared route missing");
else log(`/api/rag/answer responded ${rag.status} (alive)`);

const voiceAgent = await fetch(`${BASE}/api/voice-agent/start`, { method: "POST" });
if (voiceAgent.status === 404) log("/api/voice-agent/start ✅ removed (404)");
else fail(`/api/voice-agent/start still exists (HTTP ${voiceAgent.status})`);

const lkToken = await fetch(`${BASE}/api/livekit/token`, { method: "POST" });
if (lkToken.status === 404) fail("/api/livekit/token is GONE (404) — should be KEPT (shared)");
else log(`/api/livekit/token ✅ kept (rejects anon with ${lkToken.status})`);

// ── 5. Console errors summary ──
for (const [p, errs] of Object.entries(consoleErrors)) {
  const real = errs.filter(e => !/favicon|net::ERR_BLOCKED_BY_ORB|recaptcha|Failed to load resource/i.test(e));
  if (real.length) log(`⚠️ console errors on ${p}:`, real.slice(0, 3));
}

await browser.close();
if (failures) { console.error(`\n[check] ${failures} FAILURE(S)`); process.exit(1); }
console.log("\n[check] ALL PASSED");
process.exit(0);

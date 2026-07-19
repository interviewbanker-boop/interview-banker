// ============================================================
// Dev Server — single process: Next.js + WebSocket Relay
// Starts Next.js on :3000 and attaches the Deepgram transcription
// WebSocket relay on the same port (path: /ws).
// No second process, no port 3001 needed.
//
// Sets NODE_OPTIONS=--use-system-ca before starting.
// ============================================================

import { createServer } from "node:http";
import { spawnSync, execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");

// ── TLS: --use-system-ca MUST be active at process start ───────
// IMPORTANT: Node parses --use-system-ca (and NODE_OPTIONS) only at LAUNCH.
// Assigning process.env.NODE_OPTIONS here does NOT apply the flag to THIS
// already-running process (a latent bug in the old version of this file) — it
// only affects child processes. `npm run dev` now launches node with the flag
// directly. If this script was started WITHOUT it (e.g. `node scripts/dev-server.js`),
// re-exec once with the flag so the process that actually serves API routes
// (and thus makes outbound DeepSeek/Deepgram TLS calls) trusts the OS/corp CA store.
const hasFlag =
  process.execArgv.includes("--use-system-ca") ||
  (process.env.NODE_OPTIONS || "").includes("--use-system-ca");
if (!hasFlag && process.env.__IB_TLS_REEXEC !== "1") {
  const res = spawnSync(
    process.execPath,
    ["--use-system-ca", ...process.argv.slice(1)],
    { stdio: "inherit", env: { ...process.env, __IB_TLS_REEXEC: "1" } }
  );
  process.exit(res.status ?? 0);
}

// Also export it so any child processes/workers Next.js spawns inherit it.
const existingOptions = process.env.NODE_OPTIONS || "";
if (!existingOptions.includes("--use-system-ca")) {
  process.env.NODE_OPTIONS = existingOptions
    ? `${existingOptions} --use-system-ca`
    : "--use-system-ca";
}

console.log("[dev-server] --use-system-ca active:", process.execArgv.includes("--use-system-ca") || (process.env.NODE_OPTIONS || "").includes("--use-system-ca"));
console.log("[dev-server] NODE_OPTIONS =", process.env.NODE_OPTIONS);

// ── Preload .env.local into process.env (PROJECT-ROOT-relative) ────
// The Next API routes resolve secrets via getServerEnv() (src/lib/server-env.ts),
// whose first source is process.env. In this custom-server dev setup, Next's own
// env loading and getServerEnv's process.cwd()-based .env.local read are both
// cwd-sensitive and were NOT finding .env.local at runtime — causing the summary
// route's "DeepSeek API key unresolved from process.env AND .env.local" 503 even
// though the key is present (the WS relay worked because it reads the file
// relative to its own path). Load it here the SAME reliable way (relative to
// projectRoot, not cwd) so every route sees every secret via process.env.
try {
  const envPath = resolve(projectRoot, ".env.local");
  let loaded = 0;
  for (const line of readFileSync(envPath, "utf-8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const idx = t.indexOf("=");
    if (idx === -1) continue;
    const k = t.slice(0, idx).trim();
    let v = t.slice(idx + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    // OVERRIDE existing env vars with the committed .env.local values. In DEV
    // the committed file is the source of truth: a stale/placeholder shell var
    // (we hit a bogus `DEEPSEEK_API_KEY=sk-...` injected into the shell) would
    // otherwise shadow the real key — getServerEnv reads process.env FIRST, so
    // the 6-char placeholder won and isDeepSeekConfigured() (len>10) failed →
    // the summary route's 503. Mirrors the Python side's load_dotenv(override=True).
    // (Prod does not run this dev server, so platform env vars are unaffected.)
    if (k) {
      const overrode = k in process.env && process.env[k] !== v;
      process.env[k] = v;
      loaded++;
      if (overrode) console.log(`[dev-server]   overrode stale env var ${k}`);
    }
  }
  const dsLen = (process.env.DEEPSEEK_API_KEY || "").length;
  console.log(`[dev-server] preloaded ${loaded} vars from .env.local (DEEPSEEK_API_KEY len=${dsLen} ${dsLen > 10 ? "✅" : "❌ TOO SHORT"})`);
} catch (e) {
  console.warn("[dev-server] could not preload .env.local:", e.message);
}

if (process.env.NODE_ENV !== "production" && process.env.DEV_TLS_RELAX === "1") {
  console.warn("[dev-server] ⚠️  DEV_TLS_RELAX=1 — NODE_TLS_REJECT_UNAUTHORIZED=0 applied");
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

// ── Import relay server module ─────────────────────────────
// Dynamic import with path relative to project root
const relayPath = pathToFileURL(resolve(projectRoot, "lib/relay-server.mjs")).href;
const { attachRelayServer } = await import(relayPath);

// ── Start Next.js ──────────────────────────────────────────
console.log("[dev-server] Starting Next.js + relay on http://localhost:3000");

const { default: next } = await import("next");
const app = next({ dev: true, port: 3000 });
const handle = app.getRequestHandler();

await app.prepare();

// ── Create HTTP server with Next.js + relay ────────────────
const server = createServer((req, res) => {
  handle(req, res);
});

// Attach WebSocket relay on /ws path
attachRelayServer(server);

function startServer(retries = 3) {
  server.listen(3000, () => {
    console.log("");
    console.log("╔══════════════════════════════════════════════╗");
    console.log("║  ✅ Next.js ready on :3000                    ║");
    console.log("║  ✅ Relay ready on ws://localhost:3000/ws     ║");
    console.log("║     Tab audio + Mic → Deepgram STT            ║");
    console.log("║     No separate ports or processes needed     ║");
    console.log("╚══════════════════════════════════════════════╝");
    console.log("");
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`[dev-server] Port 3000 is in use. Attempting to free it... (${retries} retries left)`);
      if (retries <= 0) {
        console.error("[dev-server] ❌ Could not free port 3000 after multiple attempts. Please close the other process manually.");
        process.exit(1);
      }

      // Find and kill the process holding port 3000
      // (execSync imported at top — this file is an ES module, so a local
      // require() here crashed with ReferenceError and broke the retry path)
      try {
        const netstat = execSync("netstat -ano | findstr :3000", { encoding: "utf8", timeout: 5000 });
        const match = netstat.match(/LISTENING\s+(\d+)/);
        if (match) {
          const pid = match[1];
          console.log(`[dev-server] Killing PID ${pid} on port 3000...`);
          try { execSync(`taskkill /F /PID ${pid}`, { timeout: 5000 }); } catch {}
        }
      } catch { /* fall through to retry */ }

      // Retry after a short delay
      setTimeout(() => {
        server.close();
        server.listen(3000);
        startServer(retries - 1);
      }, 1000);
    } else {
      console.error("[dev-server] ❌ Server error:", err.message);
      process.exit(1);
    }
  });
}

startServer();

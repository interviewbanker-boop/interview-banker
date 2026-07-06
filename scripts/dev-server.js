// ============================================================
// Dev Server Launcher
// Sets NODE_OPTIONS=--use-system-ca BEFORE spawning Next.js.
// This is required because .env.local is loaded at Next.js
// runtime, but NODE_OPTIONS must be set at Node.js PROCESS START
// for the TLS stack to read it.
//
// Equivalent to: cross-env NODE_OPTIONS=--use-system-ca next dev
// but with zero dependencies.
// ============================================================

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");

// ── Set NODE_OPTIONS before anything else ──────────────────
// This is the key fix: .env.local can't do this because
// Node.js reads NODE_OPTIONS at startup, before Next.js loads.
const existingOptions = process.env.NODE_OPTIONS || "";
if (!existingOptions.includes("--use-system-ca")) {
  process.env.NODE_OPTIONS = existingOptions
    ? `${existingOptions} --use-system-ca`
    : "--use-system-ca";
}

console.log("[dev-server] NODE_OPTIONS =", process.env.NODE_OPTIONS);
console.log("[dev-server] Starting Next.js dev server...");

// Apply dev-only TLS workaround if --use-system-ca isn't enough
// (e.g. corporate TLS-inspecting proxy that needs full cert skip)
if (process.env.NODE_ENV !== "production") {
  // Only set this in dev, and only if the env var is explicitly requested
  if (process.env.DEV_TLS_RELAX === "1") {
    console.warn("[dev-server] ⚠️  DEV_TLS_RELAX=1 — NODE_TLS_REJECT_UNAUTHORIZED=0 applied");
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  }
}

// Spawn next dev, inheriting the modified env
const child = spawn("npx", ["next", "dev"], {
  cwd: projectRoot,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});

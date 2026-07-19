// ============================================================
// InterviewBanker — Unified Server-Side Env Reader
// ------------------------------------------------------------
// Single source of truth for reading secrets on the server.
//
// WHY THIS EXISTS:
// The WebSocket relay (lib/relay-server.mjs) reads `.env.local`
// directly off disk and works reliably. The Next.js API routes
// historically relied on `process.env`, which is NOT always
// populated the same way (custom server startup, edge/worker
// contexts, differing load order). That drift caused the summary
// route to 503 with "DeepSeek API key is missing" while the live
// relay path worked fine with the exact same key.
//
// This module unifies the two mechanisms: prefer `process.env`
// (normal path), then fall back to reading `.env.local` directly
// (the mechanism the relay already proved reliable). Both paths
// now resolve the same effective value and cannot silently drift.
//
// SERVER ONLY — never import from a client component. It reads the
// filesystem and would leak secret values into the client bundle.
// ============================================================

import { existsSync, readFileSync } from "fs";
import { dirname, resolve } from "path";

let fileEnvCache: Record<string, string> | null = null;

/**
 * Locate `.env.local` WITHOUT depending on process.cwd().
 *
 * The old version read `resolve(process.cwd(), ".env.local")`. In the custom-
 * server dev setup, the Next route execution context's cwd is NOT the project
 * root, so readFileSync threw and the key came back unresolved (the summary
 * route's "unresolved from process.env AND .env.local" 503) — while the WS
 * relay worked because it resolves the file relative to its own module path.
 * We can't rely on this module's compiled __dirname (Next bundles it into
 * .next/…), so instead walk UP from cwd until we find `.env.local`. That is
 * cwd-tolerant: it works whether cwd is the project root or any subdirectory
 * of it (e.g. .next/server).
 */
function findEnvFile(): string | null {
  let dir = process.cwd();
  for (let i = 0; i < 12; i++) {
    const candidate = resolve(dir, ".env.local");
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break; // reached filesystem root
    dir = parent;
  }
  return null;
}

/**
 * Parse `.env.local` once and cache it. Mirrors the parser in
 * lib/relay-server.mjs so both read the file identically.
 */
function loadEnvFile(): Record<string, string> {
  if (fileEnvCache) return fileEnvCache;

  const env: Record<string, string> = {};
  // Only attempt on the server. `typeof window` is the standard guard;
  // on the client this module should never be imported at all, but be safe.
  if (typeof window === "undefined") {
    try {
      const filePath = findEnvFile();
      if (filePath) {
        const contents = readFileSync(filePath, "utf-8");
        for (const line of contents.split("\n")) {
          const t = line.trim();
          if (!t || t.startsWith("#")) continue;
          const idx = t.indexOf("=");
          if (idx === -1) continue;
          const k = t.slice(0, idx).trim();
          let v = t.slice(idx + 1).trim();
          if (
            (v.startsWith('"') && v.endsWith('"')) ||
            (v.startsWith("'") && v.endsWith("'"))
          ) {
            v = v.slice(1, -1);
          }
          env[k] = v;
        }
      }
    } catch {
      // .env.local is optional (e.g. production uses real env vars).
    }
  }

  // Only cache a NON-EMPTY parse. Caching an empty object would permanently
  // poison this module instance if the very first read happened before the
  // file was reachable.
  if (Object.keys(env).length > 0) fileEnvCache = env;
  return env;
}

/**
 * Resolve a server secret from the first matching source, in order:
 *   1. process.env[name] for each provided name
 *   2. the parsed .env.local file for each provided name
 *
 * Pass multiple names to support aliases (e.g. a server var and its
 * NEXT_PUBLIC_ mirror). Returns "" if nothing resolves.
 */
export function getServerEnv(...names: string[]): string {
  for (const n of names) {
    const v = process.env[n];
    if (v && v.length > 0) return v;
  }
  const fileEnv = loadEnvFile();
  for (const n of names) {
    const v = fileEnv[n];
    if (v && v.length > 0) return v;
  }
  return "";
}

/** Clear the cached .env.local parse — primarily for tests. */
export function clearServerEnvCache(): void {
  fileEnvCache = null;
}

// ── Relay Health Check ──────────────────────────────────────
// Checks if the WebSocket relay (attached to the Next.js server)
// is running before attempting WebSocket connections.
// connections. This prevents the user from going through the
// mic permission flow only to discover the relay is down.
//
// When the relay is unavailable, components fall back to
// browser-native SpeechRecognition + SpeechSynthesis.

/** Relay health endpoint — same host as the app, no separate port. */
function getRelayHealthUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/api/relay-health`;
  }
  return "http://localhost:3000/api/relay-health";
}

/** Relay WebSocket URL — same host, path /ws. */
export function getRelayWsUrl(): string {
  if (typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${protocol}//${window.location.host}/ws`;
  }
  return "ws://localhost:3000/ws";
}

export interface RelayHealthResult {
  available: boolean;
  deepgramConfigured: boolean;
  deepseekConfigured: boolean;
  latencyMs: number;
}

// Cache the result for 30 seconds to avoid hammering the health endpoint
let cachedResult: RelayHealthResult | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

/**
 * Check if the WebSocket relay server is reachable and configured.
 * Returns cached result if checked within the last 30 seconds.
 */
export async function checkRelayHealth(): Promise<RelayHealthResult> {
  const now = Date.now();
  if (cachedResult && now - cachedAt < CACHE_TTL_MS) {
    return cachedResult;
  }

  const start = now;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(getRelayHealthUrl(), {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      cachedResult = { available: false, deepgramConfigured: false, deepseekConfigured: false, latencyMs: Date.now() - start };
      cachedAt = now;
      return cachedResult;
    }

    const data = await res.json() as { status?: string; deepgram_configured?: boolean; deepseek_configured?: boolean };
    cachedResult = {
      available: data.status === "ok",
      deepgramConfigured: data.deepgram_configured === true,
      deepseekConfigured: data.deepseek_configured === true,
      latencyMs: Date.now() - start,
    };
    cachedAt = now;
    return cachedResult;
  } catch {
    cachedResult = { available: false, deepgramConfigured: false, deepseekConfigured: false, latencyMs: Date.now() - start };
    cachedAt = now;
    return cachedResult;
  }
}

/**
 * Clear the cached health check result.
 * Call after the user starts the relay server to force a re-check.
 */
export function clearRelayCache(): void {
  cachedResult = null;
  cachedAt = 0;
}

/**
 * Check if the browser supports the Web Speech API (SpeechRecognition).
 * Used to determine if browser-native fallback is available.
 */
export function isSpeechRecognitionSupported(): boolean {
  return typeof window !== "undefined" && (
    "SpeechRecognition" in window || "webkitSpeechRecognition" in window
  );
}

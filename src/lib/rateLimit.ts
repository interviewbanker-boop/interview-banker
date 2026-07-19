// ============================================================
// InterviewBanker — Server-Side Rate Limiter
// In-memory token-bucket implementation for API protection.
// ============================================================

interface RateLimitEntry {
  tokens: number;
  lastRefill: number;
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
}

const store = new Map<string, RateLimitEntry>();

// Cleanup old entries every 10 minutes
const CLEANUP_INTERVAL = 600_000;
let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL) return;
  lastCleanup = now;
  const cutoff = now - 900_000; // Remove entries older than 15 min
  for (const [key, entry] of store) {
    if (entry.lastRefill < cutoff) store.delete(key);
  }
}

/**
 * Token-bucket rate limiter.
 * @param key — unique identifier (IP, user ID, etc.)
 * @param maxTokens — max requests allowed in the window (default 60)
 * @param windowMs — time window in ms (default 60_000 = 1 minute)
 * @returns RateLimitResult with allowed/limit/remaining/resetSeconds
 */
export function checkRateLimit(
  key: string,
  maxTokens = 60,
  windowMs = 60_000
): RateLimitResult {
  cleanup();
  const now = Date.now();

  let entry = store.get(key);
  if (!entry) {
    entry = { tokens: maxTokens, lastRefill: now };
    store.set(key, entry);
  }

  // Refill tokens based on elapsed time
  const elapsed = now - entry.lastRefill;
  const refillRate = maxTokens / windowMs;
  const refill = elapsed * refillRate;
  entry.tokens = Math.min(maxTokens, entry.tokens + refill);
  entry.lastRefill = now;

  if (entry.tokens < 1) {
    const resetSeconds = Math.ceil((1 - entry.tokens) / refillRate);
    return { allowed: false, limit: maxTokens, remaining: 0, resetSeconds: Math.max(1, resetSeconds) };
  }

  entry.tokens -= 1;
  return {
    allowed: true,
    limit: maxTokens,
    remaining: Math.floor(entry.tokens),
    resetSeconds: Math.ceil((maxTokens - entry.tokens) / refillRate),
  };
}

/**
 * Rate limiter tuned for data-heavy endpoints (question bank, resources, etc.)
 * Stricter limits to deter scraping.
 */
export function checkDataRateLimit(key: string): RateLimitResult {
  return checkRateLimit(key, 30, 60_000); // 30 requests/min
}

/**
 * Rate limiter for auth endpoints (sign-up, login, password reset).
 * Very strict to prevent brute-force and bot account creation.
 */
export function checkAuthRateLimit(key: string): RateLimitResult {
  return checkRateLimit(key, 5, 60_000); // 5 requests/min
}

/**
 * Rate limiter for write operations (community posts, feedback).
 */
export function checkWriteRateLimit(key: string): RateLimitResult {
  return checkRateLimit(key, 10, 60_000); // 10 requests/min
}

// ── Per-user + per-IP dual-key rate limiting ────────────────

/**
 * Rate limit that checks BOTH an IP key and a user key,
 * applying the STRICTER of the two limits. This prevents
 * IP rotation circumvention — a scraper must stay within
 * limits on both dimensions.
 */
export function checkRateLimitWithUser(
  ip: string,
  uid: string,
  maxTokens = 60,
  windowMs = 60_000,
  bucket = ""
): RateLimitResult {
  // Namespace by bucket so distinct endpoints don't share (and drain) one
  // counter. Empty bucket preserves the legacy global key for any caller that
  // hasn't been migrated.
  const ns = bucket ? `${bucket}:` : "";
  const ipResult = checkRateLimit(`${ns}ip:${ip}`, maxTokens, windowMs);
  const userResult = checkRateLimit(`${ns}uid:${uid}`, maxTokens, windowMs);

  // Return the stricter result (fewer remaining tokens = stricter)
  if (!ipResult.allowed) {
    logRateLimitDenied(bucket, "ip", ip, uid, maxTokens, windowMs, ipResult);
    return ipResult;
  }
  if (!userResult.allowed) {
    logRateLimitDenied(bucket, "uid", ip, uid, maxTokens, windowMs, userResult);
    return userResult;
  }
  return ipResult.remaining < userResult.remaining ? ipResult : userResult;
}

/** Partially mask an IP so denial logs are useful without storing full IPs. */
function maskIp(ip: string): string {
  if (!ip || ip === "unknown") return "unknown";
  if (ip.includes(":")) return ip.split(":").slice(0, 2).join(":") + ":…"; // IPv6
  const parts = ip.split(".");
  return parts.length === 4 ? `${parts[0]}.${parts[1]}.x.x` : ip;
}

/**
 * Informative denial log: which bucket, which dimension tripped, masked IP,
 * uid, the configured limit/window, and when it resets. Makes a recurring 429
 * fast to diagnose (is it a real burst, or a too-strict limit?).
 */
function logRateLimitDenied(
  bucket: string,
  dimension: "ip" | "uid",
  ip: string,
  uid: string,
  maxTokens: number,
  windowMs: number,
  result: RateLimitResult
): void {
  console.warn(
    `[rateLimit] DENIED bucket=${bucket || "(global)"} dimension=${dimension} ` +
    `ip=${maskIp(ip)} uid=${uid} limit=${maxTokens}/${Math.round(windowMs / 1000)}s ` +
    `resetSeconds=${result.resetSeconds}`
  );
}

/**
 * Rate limiter tuned for content-heavy endpoints (question bank, quizzes,
 * courses, resources, etc.).
 *
 * `bucket` NAMESPACES the limit per logical endpoint. This matters: without it,
 * every content endpoint (and, before the fix, every *expensive* endpoint too)
 * shared ONE per-IP/per-user counter, so unrelated endpoints drained each
 * other's budget. Always pass a distinct bucket per endpoint.
 *
 * Default 30 req/min (per IP and per user, stricter wins). Override maxTokens
 * for endpoints with different legitimate call patterns.
 */
export function checkContentEndpointRateLimit(
  ip: string,
  uid: string,
  bucket = "content",
  maxTokens = 30,
  windowMs = 60_000
): RateLimitResult {
  return checkRateLimitWithUser(ip, uid, maxTokens, windowMs, `content:${bucket}`);
}

/**
 * Rate limiter for expensive endpoints (AI generation, transcription, token
 * minting). Stricter than content to deter cost-exploitation.
 *
 * `bucket` NAMESPACES the limit per logical endpoint — REQUIRED in practice.
 * Previously all expensive endpoints shared a single 5/min per-user counter,
 * so one voice-session lifecycle (create session + mint token + looped
 * transcript writes + PATCH + summary) blew the budget and the next token
 * request got a 429. Give each endpoint its own bucket, and size maxTokens to
 * its real call pattern (e.g. looped batch writes need a higher ceiling than a
 * one-shot AI summary).
 *
 * Default 5 req/min — genuinely-expensive one-shot calls (AI summary/feedback).
 */
export function checkExpensiveEndpointRateLimit(
  ip: string,
  uid: string,
  bucket = "default",
  maxTokens = 5,
  windowMs = 60_000
): RateLimitResult {
  return checkRateLimitWithUser(ip, uid, maxTokens, windowMs, `exp:${bucket}`);
}

// ── Behavioral anomaly detection ─────────────────────────────

const accountFlags = new Map<string, { count: number; firstFlag: number }>();
const FLAG_WINDOW_MS = 300_000; // 5 minutes
const MAX_FLAGS_BEFORE_SUSPEND = 5;

/**
 * Flag an account for suspicious behavior.
 * After N flags within the window, the account is considered suspended.
 *
 * @returns { flagged: true, suspended: boolean }
 */
export function flagAccount(uid: string): { flagged: true; suspended: boolean } {
  const now = Date.now();
  let record = accountFlags.get(uid);

  if (!record || now - record.firstFlag > FLAG_WINDOW_MS) {
    // Reset the window
    record = { count: 0, firstFlag: now };
  }

  record.count++;
  accountFlags.set(uid, record);

  return {
    flagged: true,
    suspended: record.count >= MAX_FLAGS_BEFORE_SUSPEND,
  };
}

/**
 * Check if an account is currently suspended.
 */
export function isAccountSuspended(uid: string): boolean {
  const record = accountFlags.get(uid);
  if (!record) return false;
  const now = Date.now();
  if (now - record.firstFlag > FLAG_WINDOW_MS) {
    accountFlags.delete(uid);
    return false;
  }
  return record.count >= MAX_FLAGS_BEFORE_SUSPEND;
}

/**
 * Detect anomalous request velocity for a given key.
 * Returns true if the pattern suggests automated scraping
 * (e.g., >50 requests in 10 seconds).
 */
const velocityTracker = new Map<string, { count: number; windowStart: number }>();
const ANOMALY_WINDOW_MS = 10_000; // 10 seconds
const ANOMALY_THRESHOLD = 50; // 50 requests

export function detectAnomalousPattern(key: string): boolean {
  const now = Date.now();
  let record = velocityTracker.get(key);

  if (!record || now - record.windowStart > ANOMALY_WINDOW_MS) {
    record = { count: 0, windowStart: now };
    velocityTracker.set(key, record);
  }

  record.count++;

  // Clean up old entries periodically
  if (record.count % 100 === 0) {
    for (const [k, v] of velocityTracker) {
      if (now - v.windowStart > ANOMALY_WINDOW_MS) velocityTracker.delete(k);
    }
  }

  return record.count > ANOMALY_THRESHOLD;
}

// ── Legacy re-exports (delegated to bot-detection.ts) ────────
// These are kept for backward compat. New code should import
// from "@/lib/bot-detection" directly.

export { isLikelyBot, isRapidFire } from "./bot-detection";

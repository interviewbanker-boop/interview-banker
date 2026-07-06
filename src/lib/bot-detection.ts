// ============================================================
// InterviewBanker — Bot & Automation Detection
// Analyzes request headers to score likelihood of automated traffic.
//
// getBotScore(request) → 0-100 (0 = human, 100 = certainly a bot)
//   >70: likely bot — block or challenge
//   40-70: suspicious — rate-limit more aggressively
//   <40: likely human — normal rate limits apply
// ============================================================

// ── Known bot/scraper User-Agent patterns ───────────────────

const KNOWN_BOT_PATTERNS = [
  /bot/i, /crawler/i, /spider/i, /scraper/i, /curl/i, /wget/i,
  /python-requests/i, /go-http-client/i, /java/i, /libwww/i,
  /axios/i, /node-fetch/i, /scrapy/i, /php/i, /perl/i,
  /headless/i, /phantom/i, /selenium/i, /puppeteer/i, /playwright/i,
];

// Search engine bots we explicitly allow
const SEARCH_ENGINE_BOTS = /googlebot|bingbot|duckduckbot|slurp|baiduspider|yandex|applebot|facebookexternalhit|twitterbot|discordbot|slackbot/i;

/**
 * Detect likely bot based on User-Agent header.
 * Search engines are NOT flagged — they're allowed for SEO.
 */
export function isLikelyBot(userAgent: string | null): boolean {
  if (!userAgent || userAgent.length < 10) return true;
  if (SEARCH_ENGINE_BOTS.test(userAgent)) return false;
  return KNOWN_BOT_PATTERNS.some((p) => p.test(userAgent));
}

// ── Headless browser detection ──────────────────────────────

/**
 * Check headers for signatures of headless/automated browsers.
 * Real browsers send certain headers that headless modes often omit.
 */
export function isHeadlessBrowser(headers: Headers): boolean {
  let score = 0;

  // Headless Chrome often omits Accept-Language or sends a default
  const acceptLang = headers.get("accept-language");
  if (!acceptLang || acceptLang.length < 2) score += 20;

  // Missing Sec-Fetch headers (real browsers always send these for same-origin)
  if (!headers.get("sec-fetch-site")) score += 15;
  if (!headers.get("sec-fetch-mode")) score += 15;
  if (!headers.get("sec-fetch-dest")) score += 10;

  // navigator.webdriver flag (commonly set in automation)
  // This is a client-side check, but sometimes passed as a header by tools
  if (headers.get("x-webdriver") || headers.get("webdriver")) score += 25;

  // Missing Accept header entirely
  if (!headers.get("accept")) score += 10;

  // Unusual Accept that doesn't include text/html (APIs are fine, but page requests aren't)
  const accept = headers.get("accept") || "";
  if (
    accept.length > 0 &&
    !accept.includes("text/html") &&
    !accept.includes("*/*") &&
    !accept.includes("application/json")
  ) {
    score += 5;
  }

  return score >= 40; // Threshold: 40+ = likely headless
}

// ── Browser header validation ───────────────────────────────

/**
 * Validate that common browser headers are present and well-formed.
 * Returns a score deduction (0 = all good, higher = more suspicious).
 */
export function validateBrowserHeaders(headers: Headers): number {
  let deductions = 0;

  // Accept-Encoding should include gzip or br
  const acceptEncoding = headers.get("accept-encoding") || "";
  if (!acceptEncoding || (!acceptEncoding.includes("gzip") && !acceptEncoding.includes("br"))) {
    deductions += 15;
  }

  // Real browsers send a fairly long Accept-Language
  const acceptLang = headers.get("accept-language") || "";
  if (acceptLang.length < 2) deductions += 15;

  // Connection header
  const connection = headers.get("connection") || "";
  if (!connection) deductions += 5;

  return deductions; // 0 = fully valid browser headers
}

// ── Composite bot score ─────────────────────────────────────

/**
 * Get an overall bot-likelihood score (0-100).
 * 0-39:  Likely human — proceed normally
 * 40-69: Suspicious — consider tighter rate limits
 * 70-89: Likely bot — block on sensitive routes
 * 90-100: Almost certainly a bot — block everywhere
 */
export function getBotScore(request: Request): number {
  const headers = request.headers;
  const userAgent = headers.get("user-agent");
  let score = 0;

  // 1. User-Agent analysis (max 30 points)
  if (!userAgent || userAgent.length < 10) {
    score += 30; // Missing or very short UA = strong signal
  } else if (isLikelyBot(userAgent)) {
    score += 25; // Known bot pattern
  }

  // 2. Headless browser signals (max 35 points)
  if (isHeadlessBrowser(headers)) {
    score += 35;
  }

  // 3. Browser header quality (max 20 points)
  score += Math.min(20, validateBrowserHeaders(headers));

  // 4. Missing common browser-only headers (max 10 points)
  //    DNT is optional, but completely missing all optional headers is odd
  const optionalHeaders = ["dnt", "sec-gpc", "upgrade-insecure-requests"];
  const missingOptional = optionalHeaders.filter((h) => !headers.get(h)).length;
  score += Math.min(10, missingOptional * 3);

  // 5. Content-Type anomalies for GET requests (max 5 points)
  if (headers.get("content-type") && headers.get("content-length")) {
    // GET requests with Content-Type + Content-Length are unusual
    score += 5;
  }

  return Math.min(100, score);
}

/**
 * Quick check: should this request be blocked outright?
 */
export function shouldBlockBot(request: Request): boolean {
  return getBotScore(request) >= 70;
}

// ── Rapid-fire detection ─────────────────────────────────────

const requestTimestamps = new Map<string, number[]>();

/**
 * Detects rapid-fire requests (potential scraping).
 * Tracks request intervals for a given key.
 * Returns true if the average interval between the last N requests
 * is below the threshold, indicating automated-speed access.
 */
export function isRapidFire(key: string, thresholdMs = 200, sampleSize = 5): boolean {
  const now = Date.now();
  let timestamps = requestTimestamps.get(key);
  if (!timestamps) {
    timestamps = [];
    requestTimestamps.set(key, timestamps);
  }

  timestamps.push(now);
  // Keep only last sampleSize timestamps
  if (timestamps.length > sampleSize) timestamps = timestamps.slice(-sampleSize);

  if (timestamps.length >= sampleSize) {
    const intervals: number[] = [];
    for (let i = 1; i < timestamps.length; i++) {
      intervals.push(timestamps[i] - timestamps[i - 1]);
    }
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    return avgInterval < thresholdMs;
  }

  return false;
}

// ============================================================
// InterviewBanker — Next.js Middleware
// Bot detection, rate limiting, and security headers.
// ============================================================

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import { isRapidFire, getBotScore } from "@/lib/bot-detection";

// ── Helpers ──────────────────────────────────────────────────

function getIP(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")
    || "127.0.0.1";
}

/**
 * Try to extract a user UID from the Authorization header for
 * per-user rate limiting. Does NOT verify the token (that's done
 * server-side in the route handler) — just extracts the sub claim
 * from the raw JWT for rate-limit attribution.
 */
function extractUID(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7);
  try {
    // Decode JWT payload without verification (just for rate-limit key)
    const payload = token.split(".")[1];
    if (!payload) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
    return decoded?.sub || null;
  } catch {
    return null;
  }
}

// ── Rate-limit helper (dual-key: IP + user) ──────────────────

function checkDualRateLimit(
  ip: string,
  uid: string | null,
  maxTokens: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetSeconds: number } {
  const ipResult = checkRateLimit(`mw:ip:${ip}`, maxTokens, windowMs);
  if (!ipResult.allowed) return ipResult;

  if (uid) {
    const userResult = checkRateLimit(`mw:uid:${uid}`, maxTokens, windowMs);
    // Return the stricter of the two
    if (!userResult.allowed) return userResult;
    return userResult.remaining < ipResult.remaining ? userResult : ipResult;
  }

  return ipResult;
}

// ── 429 Response helper ──────────────────────────────────────

function rateLimited(resetSeconds: number, message = "Rate limit exceeded"): NextResponse {
  return new NextResponse(
    JSON.stringify({ error: message, retryAfter: resetSeconds }),
    {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(resetSeconds),
      },
    }
  );
}

// ── Middleware ────────────────────────────────────────────────

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip = getIP(request);
  const uid = extractUID(request);

  // ── Security headers (all responses) ────────────────────
  const response = NextResponse.next();

  // Prevent MIME-type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");
  // Prevent clickjacking
  response.headers.set("X-Frame-Options", "DENY");
  // XSS protection (legacy, but still recognized by older browsers)
  response.headers.set("X-XSS-Protection", "1; mode=block");
  // Referrer policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Prevent Adobe Flash/PDF from making cross-domain requests
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  // Restrict browser features (none needed by default)
  response.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(self), display-capture=(self), geolocation=(), interest-cohort=()"
  );

  // CSP — report-only mode initially (won't block, just report violations)
  // Includes reCAPTCHA domains to avoid silent script-load failures
  response.headers.set(
    "Content-Security-Policy-Report-Only",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self'",
      "connect-src 'self' https://*.firebaseio.com https://*.googleapis.com https://api.deepseek.com https://api.sendgrid.com https://api.deepgram.com https://www.google.com wss://agent.deepgram.com https://agent.deepgram.com wss://*.livekit.cloud https://*.livekit.cloud",
      "frame-src 'self' https://*.firebaseapp.com https://www.google.com/recaptcha/",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ")
  );

  // HSTS — only in production (would break localhost dev)
  if (process.env.VERCEL_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }

  // ── API route protection ────────────────────────────────
  if (pathname.startsWith("/api/")) {
    // --- Webhook exemption: server-to-server callers (Paddle) are always
    // "bot-like" (minimal headers, non-browser UA) and would fail bot
    // scoring. They authenticate via HMAC signature INSIDE the route
    // (PADDLE_WEBHOOK_SECRET), which is stronger than heuristics — skip
    // bot/rate checks entirely for them.
    if (pathname.startsWith("/api/webhooks/")) {
      return response;
    }

    // --- Bot scoring block (high-confidence bots only) ---
    const botScore = getBotScore(request);
    if (botScore >= 90) {
      // Almost certainly a bot — block outright
      return new NextResponse(
        JSON.stringify({ error: "Access denied" }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    // --- Rapid-fire detection (content endpoints) ---
    const contentApiPaths = ["/interviews/", "/quizzes", "/jobs", "/faq", "/question-bank"];
    const isContentAPI = contentApiPaths.some((p) => pathname.includes(p));
    if (isContentAPI && isRapidFire(`rapid:${uid || ip}`, 150, 5)) {
      return rateLimited(30, "Request rate too high — possible automated access");
    }

    // --- Auth endpoints — very strict ---
    if (pathname.includes("/auth/")) {
      const rate = checkRateLimit(`mw:auth:${ip}`, 5, 60_000);
      if (!rate.allowed) return rateLimited(rate.resetSeconds, "Too many auth requests");
      return response; // Don't apply general API rate limit to auth routes
    }

    // --- Content-heavy endpoints — dual-key rate limit ---
    if (isContentAPI) {
      if (botScore >= 70) {
        // Likely bot on content API — stricter limit
        const rate = checkRateLimit(`mw:bot-content:${ip}`, 5, 60_000);
        if (!rate.allowed) return rateLimited(rate.resetSeconds, "Rate limit exceeded");
      } else {
        // Normal user — moderate content rate limit
        const rate = checkDualRateLimit(ip, uid, 30, 60_000);
        if (!rate.allowed) return rateLimited(rate.resetSeconds, "Rate limit exceeded");
      }
    }

    // --- Expensive endpoints (AI, transcription) — very strict ---
    if (pathname.includes("/deepgram") || pathname.includes("/faq/ask")) {
      if (botScore >= 70) {
        return new NextResponse(
          JSON.stringify({ error: "Access denied" }),
          { status: 403, headers: { "Content-Type": "application/json" } }
        );
      }
      const rate = checkDualRateLimit(ip, uid, 5, 60_000);
      if (!rate.allowed) return rateLimited(rate.resetSeconds, "Rate limit exceeded");
    }

    // --- Default API rate limit ---
    const globalRate = checkRateLimit(`mw:global:${ip}`, 60, 60_000);
    if (!globalRate.allowed) {
      return rateLimited(globalRate.resetSeconds, "Too many requests");
    }

    return response;
  }

  // ── Bot detection for app routes ────────────────────────
  if (pathname.startsWith("/app/")) {
    if (getBotScore(request) >= 70) {
      // Challenge bots on app routes (redirect to a challenge or block)
      // For now: allow but rate-limit heavily
      const botRate = checkRateLimit(`mw:bot-app:${ip}`, 10, 60_000);
      if (!botRate.allowed) {
        return new NextResponse(
          "Rate limit exceeded. Please reduce request frequency.",
          { status: 429, headers: { "Retry-After": String(botRate.resetSeconds) } }
        );
      }
    }

    if (isRapidFire(`rapid:app:${uid || ip}`, 200, 10)) {
      return new NextResponse(
        "Request rate too high",
        { status: 429, headers: { "Retry-After": "30" } }
      );
    }
  }

  return response;
}

export const config = {
  matcher: [
    // API routes — rate limiting + bot detection
    "/api/:path*",
    // App routes — bot detection
    "/app/:path*",
    // Auth pages — rate limiting
    "/auth/:path*",
  ],
};

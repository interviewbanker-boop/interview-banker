// ============================================================
// POST /api/livekit/token
// Mints a short-lived LiveKit room join token for a realtime voice
// session. SHARED infrastructure: not tied to any single feature —
// kept for the planned Finance Discussion Agent (the retired Mock
// Interview UI was its only former caller). Server-side protection:
// Firebase auth + bot score + rate limit + anomaly detection. The
// session config is embedded as participant metadata so a LiveKit
// agent worker can read it on join.
//
// NOTE ON QUOTA: quota (voiceAgentMinutes) is tracked client-side in
// localStorage today (see src/lib/plans.ts — getCurrentUsage uses
// localStorage), so the client enforces the quota gate before calling
// this route, exactly as the rest of the app does. This route does the
// real abuse protection (auth + rate limit). Moving to server-side
// Firestore minute-billing is a flagged follow-on.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import {
  checkExpensiveEndpointRateLimit,
  detectAnomalousPattern,
  flagAccount,
} from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { getServerEnv } from "@/lib/server-env";

interface SessionConfig {
  mode?: "simulation" | "coaching";
  company?: string;
  role?: string;
  level?: string;
  topics?: string[];
  difficulties?: string[];
  questions?: { id: string; text: string; category: string; difficulty: string }[];
  sessionId?: string;
}

export async function POST(request: NextRequest) {
  // 1. Bot check
  const botScore = getBotScore(request);
  if (botScore >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting
  const ip = getIP(request);
  // 10/min: one genuine session start = ~1 token request; the headroom covers
  // "Try again" retries and a few legitimate start/stop cycles during testing.
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "livekit-token", 10);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`livekit-token:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended" : "Request rate too high" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  const apiKey = getServerEnv("LIVEKIT_API_KEY");
  const apiSecret = getServerEnv("LIVEKIT_API_SECRET");
  const livekitUrl = getServerEnv("LIVEKIT_URL", "NEXT_PUBLIC_LIVEKIT_URL");

  if (!apiKey || !apiSecret || !livekitUrl) {
    console.error("[livekit-token] CONFIG ERROR: missing LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET");
    return NextResponse.json(
      { error: "Voice interview is temporarily unavailable.", code: "LIVEKIT_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { config?: SessionConfig };
    const config: SessionConfig = body.config ?? {};

    // Unique room + participant identity per session.
    const room = `voice_${user.uid.slice(0, 8)}_${crypto.randomUUID().slice(0, 8)}`;
    const identity = `candidate_${user.uid}`;

    // Session config travels as participant metadata → the agent reads it on join.
    const metadata = JSON.stringify({
      uid: user.uid,
      mode: config.mode ?? "simulation",
      company: config.company ?? "",
      role: config.role ?? "",
      level: config.level ?? "",
      topics: config.topics ?? [],
      difficulties: config.difficulties ?? [],
      questions: (config.questions ?? []).slice(0, 20),
      sessionId: config.sessionId ?? "",
    });

    const at = new AccessToken(apiKey, apiSecret, {
      identity,
      name: config.role || "Candidate",
      ttl: "1h",
      metadata,
    });
    at.addGrant({
      roomJoin: true,
      room,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();

    return NextResponse.json({
      success: true,
      token,
      url: livekitUrl,
      room,
      identity,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to mint token";
    console.error("[livekit-token] Error:", message);
    return NextResponse.json({ error: "Failed to start voice session." }, { status: 500 });
  }
}

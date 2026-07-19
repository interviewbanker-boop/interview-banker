// ============================================================
// POST /api/assistant-sessions — Create a new assistant session
// GET  /api/assistant-sessions — List sessions for the user
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import {
  checkExpensiveEndpointRateLimit,
  detectAnomalousPattern,
  flagAccount,
} from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import {
  createAssistantSession,
  listAssistantSessions,
} from "@/lib/assistant-session-db";
import type { StreamUsed } from "@/lib/assistant-session-db";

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
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-session-create", 10);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`assistant-session:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended" : "Request rate too high" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const body = await request.json();
    const { company, stage, streamsUsed, interviewProcessId } = body as {
      company?: string;
      stage?: string;
      streamsUsed?: string;
      interviewProcessId?: string | null;
    };

    // Validate streamsUsed
    const validStreams: StreamUsed[] = ["tab", "mic", "both"];
    if (!streamsUsed || !validStreams.includes(streamsUsed as StreamUsed)) {
      return NextResponse.json(
        { error: "streamsUsed must be 'tab', 'mic', or 'both'" },
        { status: 400 }
      );
    }

    const sessionId = await createAssistantSession(user.uid, {
      company: company || "",
      stage: stage || "",
      streamsUsed: streamsUsed as StreamUsed,
      interviewProcessId: interviewProcessId ?? null,
    });

    return NextResponse.json({ success: true, sessionId }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create session";
    console.error("[assistant-sessions] Create error:", message);
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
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

  try {
    const url = new URL(request.url);
    const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10), 1), 200);

    const sessions = await listAssistantSessions(user.uid, limit);

    return NextResponse.json({ success: true, sessions });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to list sessions";
    console.error("[assistant-sessions] List error:", message);
    return NextResponse.json({ error: "Failed to list sessions" }, { status: 500 });
  }
}

// ============================================================
// GET    /api/assistant-sessions/[sessionId] — Get full session detail
// PATCH  /api/assistant-sessions/[sessionId] — Update session (endedAt, etc.)
// DELETE /api/assistant-sessions/[sessionId] — Delete session + subcollections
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
  getAssistantSession,
  deleteAssistantSession,
  updateSessionStatus,
} from "@/lib/assistant-session-db";
import type { SummaryStatus, StreamUsed } from "@/lib/assistant-session-db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-session", 30);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  try {
    const { sessionId } = await params;

    if (!sessionId || !sessionId.startsWith("as_")) {
      return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
    }

    const data = await getAssistantSession(user.uid, sessionId);

    if (!data) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, ...data });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to get session";
    console.error("[assistant-sessions] Get error:", message);
    return NextResponse.json({ error: "Failed to get session" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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
    const { sessionId } = await params;

    if (!sessionId || !sessionId.startsWith("as_")) {
      return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
    }

    const body = await request.json();
    const updates: Record<string, unknown> = {};

    if (body.endedAt !== undefined) {
      if (typeof body.endedAt !== "number") {
        return NextResponse.json({ error: "endedAt must be a number" }, { status: 400 });
      }
      updates.endedAt = body.endedAt;
    }
    if (body.summaryStatus !== undefined) {
      const validStatuses: SummaryStatus[] = ["pending", "completed", "failed"];
      if (!validStatuses.includes(body.summaryStatus as SummaryStatus)) {
        return NextResponse.json({ error: "Invalid summaryStatus" }, { status: 400 });
      }
      updates.summaryStatus = body.summaryStatus as SummaryStatus;
    }
    if (body.streamsUsed !== undefined) {
      const validStreams: StreamUsed[] = ["tab", "mic", "both"];
      if (!validStreams.includes(body.streamsUsed as StreamUsed)) {
        return NextResponse.json({ error: "Invalid streamsUsed" }, { status: 400 });
      }
      updates.streamsUsed = body.streamsUsed as StreamUsed;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid update fields provided" }, { status: 400 });
    }

    await updateSessionStatus(
      user.uid,
      sessionId,
      updates as Partial<Pick<import("@/lib/assistant-session-db").AssistantSession, "endedAt" | "summaryStatus" | "streamsUsed">>
    );

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update session";
    console.error("[assistant-sessions] Patch error:", message);
    if (message.includes("not found")) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to update session" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-session", 30);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  try {
    const { sessionId } = await params;

    if (!sessionId || !sessionId.startsWith("as_")) {
      return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
    }

    await deleteAssistantSession(user.uid, sessionId);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete session";
    console.error("[assistant-sessions] Delete error:", message);
    if (message.includes("not found")) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to delete session" }, { status: 500 });
  }
}

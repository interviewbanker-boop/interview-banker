// ============================================================
// POST /api/assistant-sessions/[sessionId]/transcript
// Batch-append transcript lines for incremental persistence.
// Accepts up to 10 lines per call to avoid Firestore write spikes.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import {
  checkExpensiveEndpointRateLimit,
  detectAnomalousPattern,
  flagAccount,
} from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { appendTranscriptLines } from "@/lib/assistant-session-db";
import type { TranscriptSpeaker, TranscriptLine } from "@/lib/assistant-session-db";

const MAX_LINES_PER_BATCH = 10;
const MAX_TEXT_LENGTH = 10_000;

export async function POST(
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
  // 60/min: the client persists the transcript in looped batches of 10 lines
  // (up to ~30 batches for a long session) — this is a cheap Firestore write,
  // not an AI call, so it needs a far higher ceiling than the "expensive" default.
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-transcript", 60);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`assistant-transcript:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended" : "Request rate too high" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const { sessionId } = await params;

    if (!sessionId || !sessionId.startsWith("as_")) {
      return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
    }

    const body = await request.json();
    const { lines } = body as { lines: TranscriptLine[] };

    // Validate lines array
    if (!Array.isArray(lines) || lines.length === 0) {
      return NextResponse.json(
        { error: "lines must be a non-empty array" },
        { status: 400 }
      );
    }

    if (lines.length > MAX_LINES_PER_BATCH) {
      return NextResponse.json(
        { error: `Maximum ${MAX_LINES_PER_BATCH} lines per batch` },
        { status: 400 }
      );
    }

    // Validate each line
    const validSpeakers: TranscriptSpeaker[] = ["Interviewer", "Candidate"];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line.speaker || !validSpeakers.includes(line.speaker)) {
        return NextResponse.json(
          { error: `Line ${i}: speaker must be 'Interviewer' or 'Candidate'` },
          { status: 400 }
        );
      }
      if (!line.text || typeof line.text !== "string" || line.text.trim().length === 0) {
        return NextResponse.json(
          { error: `Line ${i}: text must be a non-empty string` },
          { status: 400 }
        );
      }
      if (line.text.length > MAX_TEXT_LENGTH) {
        return NextResponse.json(
          { error: `Line ${i}: text exceeds maximum length of ${MAX_TEXT_LENGTH} characters` },
          { status: 400 }
        );
      }
      if (typeof line.sequenceIndex !== "number" || line.sequenceIndex < 0) {
        return NextResponse.json(
          { error: `Line ${i}: sequenceIndex must be a non-negative number` },
          { status: 400 }
        );
      }
    }

    await appendTranscriptLines(user.uid, sessionId, lines);

    return NextResponse.json({ success: true, count: lines.length });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to append transcript";
    console.error("[assistant-transcript] Error:", message);
    if (message.includes("not found")) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to append transcript" }, { status: 500 });
  }
}

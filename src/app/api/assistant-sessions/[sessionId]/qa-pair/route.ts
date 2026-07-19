// ============================================================
// POST /api/assistant-sessions/[sessionId]/qa-pair
// Add or update a QA pair (question + model answer, optionally
// candidate answer + score). Uses PATCH semantics: if qaId is
// provided, updates the existing QA pair; otherwise creates new.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import {
  checkExpensiveEndpointRateLimit,
  detectAnomalousPattern,
  flagAccount,
} from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { addQaPair, updateQaPair } from "@/lib/assistant-session-db";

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
  // 60/min: one write per detected question — frequent during an active session.
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-qa", 60);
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

    const body = await request.json();
    const { qaId, questionText, modelAnswerText, candidateAnswerText, score, scoreRationale } = body as {
      qaId?: string;
      questionText?: string;
      modelAnswerText?: string;
      candidateAnswerText?: string | null;
      score?: number | null;
      scoreRationale?: string | null;
    };

    // Update existing QA pair
    if (qaId) {
      const updates: Record<string, unknown> = {};
      if (candidateAnswerText !== undefined) updates.candidateAnswerText = candidateAnswerText;
      if (score !== undefined) updates.score = typeof score === "number" ? Math.min(100, Math.max(0, score)) : null;
      if (scoreRationale !== undefined) updates.scoreRationale = scoreRationale;

      if (Object.keys(updates).length === 0) {
        return NextResponse.json({ error: "No update fields provided" }, { status: 400 });
      }

      await updateQaPair(user.uid, sessionId, qaId, updates as Parameters<typeof updateQaPair>[3]);

      return NextResponse.json({ success: true, qaId });
    }

    // Create new QA pair
    if (!questionText || typeof questionText !== "string" || questionText.trim().length === 0) {
      return NextResponse.json(
        { error: "questionText is required and must be non-empty" },
        { status: 400 }
      );
    }
    if (!modelAnswerText || typeof modelAnswerText !== "string" || modelAnswerText.trim().length === 0) {
      return NextResponse.json(
        { error: "modelAnswerText is required and must be non-empty" },
        { status: 400 }
      );
    }

    const newQaId = await addQaPair(user.uid, sessionId, {
      questionText: questionText.trim(),
      modelAnswerText: modelAnswerText.trim(),
      candidateAnswerText: candidateAnswerText ?? null,
      score: typeof score === "number" ? Math.min(100, Math.max(0, score)) : null,
      scoreRationale: scoreRationale ?? null,
      detectedAt: Date.now(),
    });

    return NextResponse.json({ success: true, qaId: newQaId }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to save QA pair";
    console.error("[assistant-qa-pair] Error:", message);
    if (message.includes("not found")) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Failed to save QA pair" }, { status: 500 });
  }
}

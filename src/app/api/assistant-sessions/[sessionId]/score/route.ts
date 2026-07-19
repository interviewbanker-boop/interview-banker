// ============================================================
// POST /api/assistant-sessions/[sessionId]/score
// Score a candidate answer against a question. Uses DeepSeek
// to evaluate the answer and return a 0-100 score + rationale.
// This is an async side-call that doesn't block the live session.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import {
  checkExpensiveEndpointRateLimit,
  detectAnomalousPattern,
  flagAccount,
} from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { getAssistantSession, addQaPair, updateQaPair } from "@/lib/assistant-session-db";
import { generateScore, isDeepSeekConfigured } from "@/lib/deepseek-feedback";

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
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-score", 60);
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
    const { questionText, candidateAnswerText, qaId, modelAnswerText } = body as {
      questionText?: string;
      candidateAnswerText?: string;
      qaId?: string;
      modelAnswerText?: string;
    };

    if (!questionText || typeof questionText !== "string" || questionText.trim().length === 0) {
      return NextResponse.json(
        { error: "questionText is required and must be non-empty" },
        { status: 400 }
      );
    }

    if (!candidateAnswerText || typeof candidateAnswerText !== "string" || candidateAnswerText.trim().length === 0) {
      return NextResponse.json(
        { error: "candidateAnswerText is required and must be non-empty" },
        { status: 400 }
      );
    }

    // Verify session exists and belongs to user
    const sessionData = await getAssistantSession(user.uid, sessionId);
    if (!sessionData) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Build evaluation prompt — include model answer if available for reference
    const evaluationContext = modelAnswerText
      ? `Reference answer: "${modelAnswerText}"\n\nCandidate's answer: "${candidateAnswerText}"`
      : `Question: "${questionText}"\n\nCandidate's answer: "${candidateAnswerText}"`;

    // Use DeepSeek to score the answer
    let score: number | null = null;
    let rationale: string | null = null;

    if (isDeepSeekConfigured()) {
      try {
        const scoringResult = await generateScore(
          questionText,
          candidateAnswerText,
          modelAnswerText || undefined,
        );

        score = scoringResult.score;
        rationale = scoringResult.rationale;
      } catch (e) {
        console.error("[assistant-score] DeepSeek scoring failed:", e instanceof Error ? e.message : String(e));
      }
    }

    // If DeepSeek didn't produce a score, use heuristic fallback
    if (score === null) {
      const answerLen = candidateAnswerText.trim().length;
      const wordCount = candidateAnswerText.trim().split(/\s+/).length;
      // Simple heuristic: longer, more detailed answers score higher
      score = Math.min(100, Math.max(10, Math.round(
        Math.min(answerLen / 5, 40) +    // up to 40 points for length
        Math.min(wordCount / 2, 30) +     // up to 30 points for word count
        (candidateAnswerText.includes("?") ? -10 : 0) + // penalty for questions in answer
        20                                  // baseline
      )));
      rationale = "Heuristic score — AI scoring unavailable. Based on answer length and structure.";
    }

    // Persist the score
    if (qaId) {
      // Update existing QA pair
      await updateQaPair(user.uid, sessionId, qaId, {
        candidateAnswerText,
        score,
        scoreRationale: rationale,
      });
    } else {
      // Create new QA pair with the score
      await addQaPair(user.uid, sessionId, {
        questionText: questionText.trim(),
        modelAnswerText: modelAnswerText || "(No model answer available)",
        candidateAnswerText,
        score,
        scoreRationale: rationale,
        detectedAt: Date.now(),
      });
    }

    return NextResponse.json({
      success: true,
      score,
      rationale,
      modelUsed: isDeepSeekConfigured() ? "deepseek" : "heuristic",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to score answer";
    console.error("[assistant-score] Error:", message);
    return NextResponse.json({ error: "Failed to score answer" }, { status: 500 });
  }
}

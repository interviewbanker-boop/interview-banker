// POST /api/interviews/feedback
// Accepts { transcript, question, category, difficulty } — returns AI feedback
// Requires authentication (uses Claude/Deepgram API — real cost incurred).

import { NextRequest, NextResponse } from "next/server";
import { generateFeedback, isClaudeConfigured } from "@/lib/claude-feedback";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkExpensiveEndpointRateLimit, detectAnomalousPattern, flagAccount } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

export async function POST(request: NextRequest) {
  // 1. Bot check — block bots from expensive endpoints
  const botScore = getBotScore(request);
  if (botScore >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting — strict (expensive endpoint)
  const ip = getIP(request);
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded — feedback generation is rate-limited to prevent abuse" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`feedback:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended due to suspicious activity" : "Request rate too high" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const body = await request.json();
    const { transcript, question, category, difficulty } = body;

    if (!transcript || !question) {
      return NextResponse.json(
        { error: "Missing required fields: transcript, question" },
        { status: 400 }
      );
    }

    if (!transcript || transcript.trim().length < 10) {
      return NextResponse.json(
        { error: "Transcript is too short for meaningful feedback" },
        { status: 400 }
      );
    }

    const feedback = await generateFeedback(
      transcript,
      question,
      category || "general",
      difficulty || "Analyst"
    );

    return NextResponse.json({
      success: true,
      feedback,
      modelUsed: isClaudeConfigured() ? "claude" : "fallback",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Feedback generation failed";
    console.error("Feedback API error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

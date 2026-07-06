// GET /api/quizzes — List all quizzes (metadata only, no questions)
// Rate-limited but publicly readable — quiz metadata is not sensitive content.

import { NextRequest, NextResponse } from "next/server";
import { QUIZZES } from "@/lib/quizData";
import { getIP } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

export async function GET(request: NextRequest) {
  // 1. Bot check
  if (getBotScore(request) >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Rate limiting (per-IP, quizzes list is public but still rate-limited)
  const ip = getIP(request);
  const rate = checkRateLimit(`quizzes-list:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  const list = QUIZZES.map(({ id, name, description, category, estimatedTime, passingScore, difficulty, questions }) => ({
    id, name, description, category, estimatedTime, passingScore, difficulty,
    questionCount: questions.length,
  }));
  return NextResponse.json({ quizzes: list });
}

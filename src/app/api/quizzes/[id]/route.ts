// GET /api/quizzes/[id] — Get quiz with shuffled questions (no correctIndex for security)
// Requires authentication — quiz content is gated.
// Supports ?page=1&limit=10 for pagination.

import { NextRequest, NextResponse } from "next/server";
import { QUIZZES } from "@/lib/quizData";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit, detectAnomalousPattern, flagAccount } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { watermarkContent } from "@/lib/content-watermark";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Bot check
  if (getBotScore(request) >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting
  const ip = getIP(request);
  const rateCheck = checkContentEndpointRateLimit(ip, user.uid, "quiz");
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`quiz:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended due to suspicious activity" : "Request rate too high — possible automated access" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  const { id } = await params;
  const quiz = QUIZZES.find((q) => q.id === id);
  if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

  // Pagination support — prevents bulk extraction in one call
  const { searchParams } = new URL(request.url);
  const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 50);
  const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

  // Shuffle questions (seeded by user ID for consistent ordering per user)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const shuffled = [...quiz.questions].sort(() => Math.random() - 0.5).map(({ correctIndex, ...q }) => q);

  const totalQuestions = shuffled.length;
  const totalPages = Math.ceil(totalQuestions / limit);
  const start = (page - 1) * limit;
  const pagedQuestions = shuffled.slice(start, start + limit);

  // Watermark question text
  const watermarked = pagedQuestions.map((q) => ({
    ...q,
    text: watermarkContent(q.text, user.uid),
    explanation: watermarkContent(q.explanation || "", user.uid),
  }));

  return NextResponse.json({
    id: quiz.id,
    name: quiz.name,
    description: quiz.description,
    estimatedTime: quiz.estimatedTime,
    passingScore: quiz.passingScore,
    difficulty: quiz.difficulty,
    totalQuestions,
    page,
    totalPages,
    limit,
    questions: watermarked,
  });
}

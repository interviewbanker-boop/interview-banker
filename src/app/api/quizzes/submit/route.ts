// POST /api/quizzes/submit — Grade quiz answers
// Requires authentication.

import { NextRequest, NextResponse } from "next/server";
import { QUIZZES } from "@/lib/quizData";
import { getAuthFromRequest } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

export async function POST(request: NextRequest) {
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
  const rate = checkRateLimit(`quiz-submit:${user.uid}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const { quizId, answers } = body as { quizId: string; answers: number[] };

    const quiz = QUIZZES.find((q) => q.id === quizId);
    if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

    if (!answers || answers.length !== quiz.questions.length) {
      return NextResponse.json({ error: `Expected ${quiz.questions.length} answers, got ${answers?.length || 0}` }, { status: 400 });
    }

    let correct = 0;
    const results = quiz.questions.map((q, i) => {
      const isCorrect = answers[i] === q.correctIndex;
      if (isCorrect) correct++;
      return {
        questionId: q.id,
        question: q.text,
        userAnswer: answers[i],
        correctAnswer: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const score = Math.round((correct / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    return NextResponse.json({
      quizId: quiz.id,
      quizName: quiz.name,
      totalQuestions: quiz.questions.length,
      correct,
      score,
      passed,
      passingScore: quiz.passingScore,
      results,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

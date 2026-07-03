// POST /api/quizzes/submit — Grade quiz answers
import { NextRequest, NextResponse } from "next/server";
import { QUIZZES } from "@/lib/quizData";

export async function POST(request: NextRequest) {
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

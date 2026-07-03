// GET /api/quizzes/[id] — Get quiz with shuffled questions (no correctIndex for security)
import { NextRequest, NextResponse } from "next/server";
import { QUIZZES } from "@/lib/quizData";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const quiz = QUIZZES.find((q) => q.id === id);
  if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });

  // Shuffle questions and strip correctIndex for client delivery
  const shuffled = [...quiz.questions].sort(() => Math.random() - 0.5).map(({ correctIndex: _, ...q }) => q);

  return NextResponse.json({
    id: quiz.id,
    name: quiz.name,
    description: quiz.description,
    estimatedTime: quiz.estimatedTime,
    passingScore: quiz.passingScore,
    difficulty: quiz.difficulty,
    questionCount: shuffled.length,
    questions: shuffled,
  });
}

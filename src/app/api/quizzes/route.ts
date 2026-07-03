// GET /api/quizzes — List all quizzes (metadata only, no questions)
import { NextResponse } from "next/server";
import { QUIZZES } from "@/lib/quizData";

export async function GET() {
  const list = QUIZZES.map(({ id, name, description, category, estimatedTime, passingScore, difficulty, questions }) => ({
    id, name, description, category, estimatedTime, passingScore, difficulty,
    questionCount: questions.length,
  }));
  return NextResponse.json({ quizzes: list });
}

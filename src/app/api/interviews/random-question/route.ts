// GET /api/interviews/random-question
// Returns a random finance interview question. Optional filters: ?category=&difficulty=

import { NextRequest, NextResponse } from "next/server";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const difficulty = searchParams.get("difficulty");

  let pool = [...FINANCE_QUESTIONS];

  if (category && category !== "all") {
    pool = pool.filter((q) => q.category === category);
  }
  if (difficulty && difficulty !== "all") {
    pool = pool.filter((q) => q.difficulty === difficulty);
  }

  if (pool.length === 0) {
    return NextResponse.json({ error: "No questions match the filters" }, { status: 404 });
  }

  const index = Math.floor(Math.random() * pool.length);
  return NextResponse.json({ question: pool[index], totalAvailable: pool.length });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { category, difficulty, exclude = [] } = body;

  let pool = FINANCE_QUESTIONS.filter((q) => !exclude.includes(q.id));

  if (category && category !== "all") {
    pool = pool.filter((q) => q.category === category);
  }
  if (difficulty && difficulty !== "all") {
    pool = pool.filter((q) => q.difficulty === difficulty);
  }

  if (pool.length === 0) {
    return NextResponse.json({ error: "No questions available" }, { status: 404 });
  }

  const index = Math.floor(Math.random() * pool.length);
  return NextResponse.json({ question: pool[index], totalAvailable: pool.length });
}

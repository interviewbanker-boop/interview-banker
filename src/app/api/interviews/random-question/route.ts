// GET /api/interviews/random-question
// Returns a random finance interview question. Optional filters: ?category=&difficulty=
// Requires authentication — content is gated behind login.

import { NextRequest, NextResponse } from "next/server";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit, detectAnomalousPattern, flagAccount } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { watermarkContent } from "@/lib/content-watermark";

export async function GET(request: NextRequest) {
  // 1. Bot check
  const botScore = getBotScore(request);
  if (botScore >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required (free+ users)
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting
  const ip = getIP(request);
  const rateCheck = checkContentEndpointRateLimit(ip, user.uid, "random-question");
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`questions:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended due to suspicious activity" : "Request rate too high — possible automated access" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  // 5. Serve the question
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
  const question = { ...pool[index] };

  // Watermark the question text for leak tracing
  if (question.text) {
    question.text = watermarkContent(question.text, user.uid);
  }

  return NextResponse.json({ question, totalAvailable: pool.length });
}

export async function POST(request: NextRequest) {
  // Same protections as GET
  const botScore = getBotScore(request);
  if (botScore >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const ip = getIP(request);
  const rateCheck = checkContentEndpointRateLimit(ip, user.uid, "random-question");
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  if (detectAnomalousPattern(`questions:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended due to suspicious activity" : "Request rate too high" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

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
  const question = { ...pool[index] };

  if (question.text) {
    question.text = watermarkContent(question.text, user.uid);
  }

  return NextResponse.json({ question, totalAvailable: pool.length });
}

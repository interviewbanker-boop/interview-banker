// GET /api/faq/search?q=query&category=Category
// POST /api/faq/search — { query, category }
// Public endpoint (help content) — rate-limited but no auth required.

import { NextRequest, NextResponse } from "next/server";
import { ALL_FAQS, searchFAQs, searchByCategory, FAQ_CATEGORIES } from "@/lib/faqDatabase";
import { getIP } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

export async function GET(request: NextRequest) {
  // 1. Bot check
  if (getBotScore(request) >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Rate limiting
  const ip = getIP(request);
  const rate = checkRateLimit(`faq-search:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const category = searchParams.get("category");

  if (!query) {
    return NextResponse.json({
      totalFAQs: ALL_FAQS.length,
      categories: FAQ_CATEGORIES,
      hint: "Use ?q=your question to search, optional &category=Category to filter",
    });
  }

  const result = category && category !== "All"
    ? searchByCategory(query, category)
    : searchFAQs(query);

  return NextResponse.json({
    query,
    category: category || "All",
    found: !!result,
    result,
    totalFAQs: ALL_FAQS.length,
  });
}

export async function POST(request: NextRequest) {
  if (getBotScore(request) >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const ip = getIP(request);
  const rate = checkRateLimit(`faq-search:${ip}`, 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  try {
    const { query, category } = await request.json();
    if (!query) return NextResponse.json({ error: "Missing query" }, { status: 400 });

    const result = category && category !== "All"
      ? searchByCategory(query, category)
      : searchFAQs(query);

    return NextResponse.json({ query, found: !!result, result });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// GET /api/faq/search?q=query&category=Category
// POST /api/faq/search — { query, category }
import { NextRequest, NextResponse } from "next/server";
import { ALL_FAQS, searchFAQs, searchByCategory, FAQ_CATEGORIES } from "@/lib/faqDatabase";

export async function GET(request: NextRequest) {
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

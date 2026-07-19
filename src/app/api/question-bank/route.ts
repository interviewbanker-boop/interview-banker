// ============================================================
// GET /api/question-bank
// Paginated, auth-gated access to the 1000+ question bank.
// This is the PRIMARY protection for the app's core IP — the
// question bank is no longer bundled client-side in its entirety.
//
// Query params:
//   ?category=Valuation&difficulty=Medium&region=All&page=1&limit=20
//
// Max 20 questions per request. Requires authentication (free+).
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit, detectAnomalousPattern, flagAccount } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { watermarkContent } from "@/lib/content-watermark";
import { QUESTION_BANK_1000 } from "@/lib/questionBank1000";
import { EXPANDED_QUESTIONS } from "@/lib/questionBankExpanded";

// ── Merge all question sources ───────────────────────────────
// Map to a unified shape for the API response
interface UnifiedQuestion {
  id: string;
  text: string;
  category: string;
  difficulty: string;
  options: string[];
  explanation: string;
  companies: string[];
  region: string;
}

function buildUnifiedPool(): UnifiedQuestion[] {
  const pool: UnifiedQuestion[] = [];

  // Core bank (1000 questions)
  for (const q of QUESTION_BANK_1000) {
    pool.push({
      id: q.id,
      text: q.text,
      category: q.category,
      difficulty: q.difficulty,
      options: q.options,
      explanation: q.explanation,
      companies: q.companies,
      region: q.region,
    });
  }

  // Expanded bank (650+ questions)
  for (const q of EXPANDED_QUESTIONS) {
    pool.push({
      id: q.id,
      text: q.text,
      category: q.category,
      difficulty: q.difficulty,
      options: q.options,
      explanation: q.explanation,
      companies: q.companies,
      region: q.region,
    });
  }

  return pool;
}

// Cache the pool in memory (server-side, not sent to client)
let _cachedPool: UnifiedQuestion[] | null = null;
function getPool(): UnifiedQuestion[] {
  if (!_cachedPool) {
    _cachedPool = buildUnifiedPool();
  }
  return _cachedPool;
}

// ── Extract unique filter values ─────────────────────────────
let _cachedCategories: string[] | null = null;
let _cachedDifficulties: string[] | null = null;
let _cachedRegions: string[] | null = null;

function getCategories(): string[] {
  if (!_cachedCategories) {
    _cachedCategories = [...new Set(getPool().map((q) => q.category))].sort();
  }
  return _cachedCategories;
}

function getDifficulties(): string[] {
  if (!_cachedDifficulties) {
    _cachedDifficulties = [...new Set(getPool().map((q) => q.difficulty))].sort();
  }
  return _cachedDifficulties;
}

function getRegions(): string[] {
  if (!_cachedRegions) {
    _cachedRegions = [...new Set(getPool().map((q) => q.region))].sort();
  }
  return _cachedRegions;
}

// ── Route handler ────────────────────────────────────────────

export async function GET(request: NextRequest) {
  // 1. Bot check — strict for question bank (core IP)
  const botScore = getBotScore(request);
  if (botScore >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required (free+)
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting — this IS the content endpoint
  const ip = getIP(request);
  const rateCheck = checkContentEndpointRateLimit(ip, user.uid, "question-bank");
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection — a scraper hitting this endpoint rapidly
  if (detectAnomalousPattern(`question-bank:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    console.warn(`[Security] Anomalous pattern detected for user ${user.uid}`);
    return NextResponse.json(
      {
        error: suspended
          ? "Account temporarily suspended due to suspicious activity. Contact support if you believe this is an error."
          : "Request rate too high — possible automated access. Please slow down.",
      },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  // 5. Parse filters & pagination
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") || "All";
  const difficulty = searchParams.get("difficulty") || "All";
  const region = searchParams.get("region") || "All";
  const search = searchParams.get("search") || "";
  const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 20); // MAX 20
  const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

  // 6. Filter
  let pool = getPool();

  if (category !== "All") {
    pool = pool.filter((q) => q.category === category);
  }
  if (difficulty !== "All") {
    pool = pool.filter((q) => q.difficulty === difficulty);
  }
  if (region !== "All") {
    pool = pool.filter((q) => q.region === region);
  }
  if (search) {
    const q = search.toLowerCase();
    pool = pool.filter(
      (item) =>
        item.text.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.companies.some((c) => c.toLowerCase().includes(q))
    );
  }

  // 7. Paginate
  const total = pool.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const start = (page - 1) * limit;
  const results = pool.slice(start, start + limit);

  // 8. Watermark content
  const watermarked = results.map((q) => ({
    id: q.id,
    text: watermarkContent(q.text, user.uid),
    category: q.category,
    difficulty: q.difficulty,
    options: q.options,
    explanation: watermarkContent(q.explanation, user.uid),
    companies: q.companies,
    region: q.region,
  }));

  return NextResponse.json({
    total,
    page,
    totalPages,
    limit,
    categories: getCategories(),
    difficulties: getDifficulties(),
    regions: getRegions(),
    questions: watermarked,
  });
}

// ============================================================
// POST /api/rag/answer
// Single entry point to the SHARED 3-tier RAG layer, used by BOTH:
//   - the AI Assistant "AI Interview Notes" flow (AssistantLiveCoach), and
//   - (server-side) any Next surface that needs a grounded answer.
// A future LiveKit agent worker (Finance Discussion Agent) can call the
// Python RAG service directly (over HTTP) — this route is the browser-facing
// proxy so every caller shares ONE matching implementation (no duplicate logic).
//
// Tiering lives in the Python RAG service (agent-worker/rag/tiers.py):
//   Tier 1 quiz-bank match ≥ threshold  → pre-written answer, no LLM
//   Tier 2 vault-grounded generation     → DeepSeek + retrieved chunks
//   Tier 3 ungrounded DeepSeek fallback  → last resort
//
// Resilience: if the RAG service is unreachable, we degrade to a plain
// DeepSeek hint here (an equivalent of Tier 3) so AI Notes keeps working.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkExpensiveEndpointRateLimit, detectAnomalousPattern } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { getServerEnv } from "@/lib/server-env";
import { generateHint } from "@/lib/deepseek-feedback";

interface RagAnswer {
  tier: "quiz-bank" | "vault-grounded" | "ungrounded" | "ungrounded-fallback";
  answer: string;
  scores: { quiz?: number; vault?: number };
  matchedQuestion?: string;
}

export async function POST(request: NextRequest) {
  // 1. Bot check
  const botScore = getBotScore(request);
  if (botScore >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting
  const ip = getIP(request);
  // 30/min: the live AI Interview Notes coach calls this once per detected
  // question. Its own bucket so it never competes with session/summary writes.
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "rag-answer", 30);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`rag-answer:${user.uid}`)) {
    return NextResponse.json({ error: "Request rate too high" }, { status: 429, headers: { "Retry-After": "60" } });
  }

  const body = (await request.json().catch(() => ({}))) as { question?: string; categories?: string[] };
  const question = (body.question || "").trim();
  if (!question || question.length < 3) {
    return NextResponse.json({ error: "Missing or too-short question" }, { status: 400 });
  }
  // Optional Step-7 topic scoping — forwarded to the RAG service when the caller
  // provides it (e.g. a future session-level topic selector). Ignored otherwise.
  const categories = Array.isArray(body.categories)
    ? body.categories.filter((c) => typeof c === "string" && c.trim().length > 0).slice(0, 24)
    : undefined;

  const ragUrl = getServerEnv("RAG_SERVICE_URL");

  // Try the shared RAG service first.
  if (ragUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      const res = await fetch(`${ragUrl.replace(/\/$/, "")}/rag/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(categories && categories.length ? { question, categories } : { question }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as RagAnswer;
        console.log(`[rag-answer] tier=${data.tier} scores=${JSON.stringify(data.scores)} q="${question.slice(0, 60)}"`);
        return NextResponse.json({ success: true, ...data });
      }
      console.warn("[rag-answer] RAG service non-ok:", res.status, "— falling back to plain DeepSeek");
    } catch (e) {
      console.warn("[rag-answer] RAG service unreachable:", e instanceof Error ? e.message : String(e), "— falling back to plain DeepSeek");
    }
  } else {
    console.warn("[rag-answer] RAG_SERVICE_URL not set — using plain DeepSeek fallback");
  }

  // Resilience fallback (equivalent to Tier 3) so AI Notes keeps working.
  try {
    const answer = await generateHint(question);
    console.log(`[rag-answer] tier=ungrounded-fallback q="${question.slice(0, 60)}"`);
    return NextResponse.json({
      success: true,
      tier: "ungrounded-fallback",
      answer,
      scores: {},
    } satisfies { success: true } & RagAnswer);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Answer generation failed";
    console.error("[rag-answer] fallback failed:", message);
    return NextResponse.json({ error: "Answer temporarily unavailable.", code: "RAG_UNAVAILABLE" }, { status: 503 });
  }
}

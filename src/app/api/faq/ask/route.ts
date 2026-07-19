// POST /api/faq/ask
// DeepSeek-powered FAQ retrieval — expensive endpoint, aggressively rate-limited.
// Public (no auth) but very strict rate limiting to prevent cost exploitation.

import { NextRequest, NextResponse } from "next/server";
import { ALL_FAQS } from "@/lib/faqDatabase";
import { getIP } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { getServerEnv } from "@/lib/server-env";

const DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions";

// Unified key read — same source as the relay and all other DeepSeek callers.
function getApiKey(): string {
  return getServerEnv("DEEPSEEK_API_KEY");
}

function isConfigured(): boolean {
  return getApiKey().length > 10;
}

function buildFAQContext(): string {
  return ALL_FAQS.map(f =>
    `[${f.category}] Q: ${f.question}\nA: ${f.answer}`
  ).join("\n\n");
}

const SYSTEM_PROMPT = `You are a helpful support assistant for InterviewBanker, an AI-powered finance interview preparation platform. Answer user questions about the website — features, accounts, subscriptions, navigation, troubleshooting.

Return your response as JSON: { "answer": string, "confidence": "high"|"medium"|"low", "category": string|null }

Rules:
1. Answer ONLY from the FAQ content below — do not make up information
2. If the FAQ doesn't cover the topic, set confidence to "low" and suggest contacting support
3. Finance technical questions (DCF, LBO, etc.) → redirect to the Question Bank or Finance Quizzes
4. Be concise — users want quick help

FAQ CONTENT:
---
${buildFAQContext()}
---`;

export async function POST(request: NextRequest) {
  if (getBotScore(request) >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  const ip = getIP(request);
  const rate = checkRateLimit(`faq-ask:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  try {
    const { query } = await request.json();
    if (!query || query.trim().length < 2) {
      return NextResponse.json({ error: "Query too short" }, { status: 400 });
    }

    if (!isConfigured()) {
      const { searchFAQs } = await import("@/lib/faqDatabase");
      const result = searchFAQs(query);
      return NextResponse.json({
        query, found: !!result,
        answer: result?.answer || "I couldn't find an answer. Try rephrasing or contact support.",
        category: result?.category || null, confidence: result ? "medium" : "low", method: "keyword",
      });
    }

    const response = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getApiKey()}` },
      body: JSON.stringify({
        model: "deepseek-chat", max_tokens: 500, temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `User question: "${query}"\n\nFind the most relevant FAQ answer and respond in the JSON format specified.` },
        ],
      }),
    });

    if (!response.ok) {
      const { searchFAQs } = await import("@/lib/faqDatabase");
      const result = searchFAQs(query);
      return NextResponse.json({
        query, found: !!result,
        answer: result?.answer || "I couldn't find an answer.", category: result?.category || null,
        confidence: result ? "medium" : "low", method: "keyword-fallback",
      });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        return NextResponse.json({
          query, found: parsed.confidence !== "low",
          answer: parsed.answer || "No specific answer found.",
          category: parsed.category || null, confidence: parsed.confidence || "medium", method: "deepseek",
        });
      } catch {
        return NextResponse.json({
          query, found: true, answer: text.trim(), category: null, confidence: "medium", method: "deepseek-raw",
        });
      }
    }

    return NextResponse.json({
      query, found: text.trim().length > 10, answer: text.trim(), category: null, confidence: "medium", method: "deepseek-raw",
    });

  } catch (e) {
    console.error("[FAQ Ask]", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { error: "Failed to process", answer: "Something went wrong. Please try again.", confidence: "low", found: false },
      { status: 500 }
    );
  }
}

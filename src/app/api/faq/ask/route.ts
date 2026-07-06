// POST /api/faq/ask
// Claude-powered FAQ retrieval — expensive endpoint, aggressively rate-limited.
// Public (no auth) but very strict rate limiting to prevent cost exploitation.

import { NextRequest, NextResponse } from "next/server";
import { ALL_FAQS } from "@/lib/faqDatabase";
import { getIP } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

const CLAUDE_API_URL = "https://api.anthropic.com/v1/messages";

function getClaudeKey(): string {
  return process.env.CLAUDE_API_KEY || process.env.NEXT_PUBLIC_CLAUDE_API_KEY || "";
}

function isClaudeReady(): boolean {
  return getClaudeKey().length > 10;
}

function buildFAQContext(): string {
  return ALL_FAQS.map(f =>
    `[${f.category}] Q: ${f.question}\nA: ${f.answer}`
  ).join("\n\n");
}

const SYSTEM_PROMPT = `You are a helpful support assistant for InterviewBanker, an AI-powered finance interview preparation platform. Your job is to help users with questions about the website itself — how features work, account management, troubleshooting, subscriptions, navigation, and similar.

You have access to the site's FAQ database. Answer the user's question based on the FAQ content provided below. If the FAQ content does contain a relevant answer, extract and summarize it clearly. If the FAQ content does NOT contain a relevant answer, say so honestly and suggest the user contact support.

IMPORTANT RULES:
1. Answer ONLY from the FAQ content provided — do not make up information
2. Be concise and direct — users want quick help, not essays
3. If the question is about finance technical topics (DCF, LBO, valuation, etc.), politely redirect them to the Question Bank or Mock Interview features instead of answering
4. If you are unsure or the FAQ doesn't cover the topic, set confidence to "low"
5. Return your response as a JSON object with fields: answer (string), confidence ("high"|"medium"|"low"), category (string or null)

FAQ CONTENT:
---
${buildFAQContext()}
---`;

export async function POST(request: NextRequest) {
  // 1. Bot check — block bots from expensive endpoint
  if (getBotScore(request) >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Aggressive rate limiting — Claude API calls cost money
  const ip = getIP(request);
  const rate = checkRateLimit(`faq-ask:${ip}`, 5, 60_000); // 5 req/min
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded — this endpoint is rate-limited to prevent abuse" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  try {
    const { query } = await request.json();
    if (!query || query.trim().length < 2) {
      return NextResponse.json({ error: "Query too short" }, { status: 400 });
    }

    // If Claude is not configured, fall back to keyword matching
    if (!isClaudeReady()) {
      const { searchFAQs } = await import("@/lib/faqDatabase");
      const result = searchFAQs(query);
      return NextResponse.json({
        query,
        found: !!result,
        answer: result?.answer || "I couldn't find an answer to your question. Try rephrasing or contact support.",
        category: result?.category || null,
        confidence: result ? "medium" : "low",
        method: "keyword",
      });
    }

    const apiKey = getClaudeKey();
    const response = await fetch(CLAUDE_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 500,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `User question: "${query}"\n\nPlease find the most relevant FAQ answer and respond in the JSON format specified.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const { searchFAQs } = await import("@/lib/faqDatabase");
      const result = searchFAQs(query);
      return NextResponse.json({
        query,
        found: !!result,
        answer: result?.answer || "I couldn't find an answer to your question. Try rephrasing or contact support.",
        category: result?.category || null,
        confidence: result ? "medium" : "low",
        method: "keyword-fallback",
      });
    }

    const data = await response.json();
    const text = data.content?.[0]?.text || "";

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        return NextResponse.json({
          query,
          found: parsed.confidence !== "low",
          answer: parsed.answer || "I couldn't find a specific answer to your question.",
          category: parsed.category || null,
          confidence: parsed.confidence || "medium",
          method: "claude",
        });
      } catch {
        return NextResponse.json({
          query,
          found: true,
          answer: text.trim() || "I received your question but couldn't process the response. Please try again.",
          category: null,
          confidence: "medium",
          method: "claude-raw",
        });
      }
    }

    return NextResponse.json({
      query,
      found: text.trim().length > 10,
      answer: text.trim() || "I couldn't generate a response. Please try rephrasing your question.",
      category: null,
      confidence: "medium",
      method: "claude-raw",
    });

  } catch (e) {
    console.error("[FAQ Ask] Failed:", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { error: "Failed to process your question", answer: "Sorry, something went wrong. Please try again or contact support.", confidence: "low", found: false },
      { status: 500 }
    );
  }
}

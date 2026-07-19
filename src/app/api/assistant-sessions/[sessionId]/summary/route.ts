// ============================================================
// POST /api/assistant-sessions/[sessionId]/summary
// Generate or regenerate a session summary. Reads full transcript
// and QA pairs from Firestore (no truncation), calls DeepSeek,
// and persists the structured result. Retryable on failure (max 3).
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import {
  checkExpensiveEndpointRateLimit,
  detectAnomalousPattern,
  flagAccount,
} from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import {
  getAssistantSession,
  saveSummary,
  updateSessionStatus,
  replaceQaPairs,
  type QaPair,
  type TranscriptLine,
} from "@/lib/assistant-session-db";
import {
  generateSummary,
  generateScore,
  generateHint,
  isDeepSeekConfigured,
} from "@/lib/deepseek-feedback";
import { getServerEnv } from "@/lib/server-env";
import { detectQuestion } from "@/lib/questionDetection";

const MAX_RETRY_COUNT = 3;
const CHUNK_THRESHOLD_CHARS = 50000;

// ── Insufficient-content thresholds (Part 3) — named + adjustable ──
// A session is "insufficient" for a scored evaluation only if it has BOTH too
// few detected questions AND too little transcript. (Either one alone is enough
// to attempt a summary.)
const MIN_DETECTED_QUESTIONS = 1;
const MIN_TRANSCRIPT_WORDS = 40;

// ── Per-question scoring bound (Part 2) ──
// Cap how many questions we run through the model-answer + scoring pipeline per
// summary, to bound latency/cost. Logged if we truncate (no silent cap).
const MAX_SCORED_QUESTIONS = 12;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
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
  // 5/min: genuinely expensive one-shot AI call. Per-session retries are
  // additionally bounded by MAX_RETRY_COUNT below.
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid, "assistant-summary", 5);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`assistant-summary:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended" : "Request rate too high" },
      { status: suspended ? 403 : 429, headers: { "Retry-After": "60" } }
    );
  }

  try {
    const { sessionId } = await params;

    if (!sessionId || !sessionId.startsWith("as_")) {
      return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
    }

    // Pre-flight check: is DeepSeek configured?
    // With the unified server-env reader this resolves the same key the
    // live relay uses, so this branch should only fire on a genuinely
    // absent/empty key. Log the precise cause server-side, but do NOT
    // leak internal config details ("API key missing") to the client —
    // return a generic, distinguishable message instead.
    if (!isDeepSeekConfigured()) {
      console.error(
        "[assistant-summary] CONFIG ERROR: DeepSeek API key unresolved from process.env AND .env.local " +
        "(checked DEEPSEEK_API_KEY). Summary cannot be generated."
      );
      await updateSessionStatus(user.uid, sessionId, { summaryStatus: "failed" }).catch(() => {});
      return NextResponse.json(
        {
          error: "Summary is temporarily unavailable. Your session was saved — please retry shortly.",
          code: "AI_SERVICE_UNAVAILABLE",
        },
        { status: 503 }
      );
    }

    // Fetch full session data from Firestore
    const data = await getAssistantSession(user.uid, sessionId);
    if (!data) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const { session, transcriptLines, qaPairs, summary: existingSummary } = data;

    // Check retry limit
    const currentRetryCount = existingSummary?.retryCount ?? 0;
    if (currentRetryCount >= MAX_RETRY_COUNT) {
      return NextResponse.json(
        { error: `Maximum retry count (${MAX_RETRY_COUNT}) exceeded for this session` },
        { status: 429 }
      );
    }

    // ── Part 3: insufficient-content guard ──────────────────
    // Don't force a scored evaluation out of nothing (e.g. session ended
    // immediately, no questions detected). Detect explicitly and return a
    // clear, honest state rather than erroring or fabricating a score.
    const transcriptWordCount = transcriptLines.reduce(
      (n, l) => n + (l.text?.trim() ? l.text.trim().split(/\s+/).length : 0),
      0
    );
    if (qaPairs.length < MIN_DETECTED_QUESTIONS && transcriptWordCount < MIN_TRANSCRIPT_WORDS) {
      console.log(`[assistant-summary] INSUFFICIENT content for ${sessionId}: ${qaPairs.length} question(s), ${transcriptWordCount} words (thresholds: ${MIN_DETECTED_QUESTIONS} q OR ${MIN_TRANSCRIPT_WORDS} words)`);
      await updateSessionStatus(user.uid, sessionId, { summaryStatus: "insufficient" });
      return NextResponse.json({
        success: true,
        insufficient: true,
        reason: "This session doesn't have enough content to generate a meaningful summary.",
        detail: `Needs at least ${MIN_DETECTED_QUESTIONS} detected question or ${MIN_TRANSCRIPT_WORDS} spoken words; this session had ${qaPairs.length} question(s) and ${transcriptWordCount} words.`,
      });
    }

    // Mark session as pending while generating
    await updateSessionStatus(user.uid, sessionId, { summaryStatus: "pending" });

    // ── Part 2: per-question scoring vs model answers ───────
    // Reuse the SAME pipelines as live hints/scoring: 3-tier RAG for the model
    // answer, generateScore() for the per-answer 1-100 score + rationale.
    // Works on ALREADY-STORED sessions: uses stored qaPairs when present, else
    // derives Q/A from the stored transcript. Result is persisted (idempotent
    // replace) so the historical detail view shows per-question scores.
    const sourcePairs = qaPairs.length > 0
      ? qaPairs
      : deriveQaFromTranscript(transcriptLines);
    if (sourcePairs.length > MAX_SCORED_QUESTIONS) {
      console.log(`[assistant-summary] scoring first ${MAX_SCORED_QUESTIONS} of ${sourcePairs.length} questions (capped)`);
    }
    const scoredPairs = await scoreQuestions(sourcePairs.slice(0, MAX_SCORED_QUESTIONS));
    if (scoredPairs.length > 0) {
      await replaceQaPairs(user.uid, sessionId, scoredPairs).catch((e) =>
        console.warn("[assistant-summary] replaceQaPairs failed (non-fatal):", e instanceof Error ? e.message : e)
      );
    }
    const perQuestionScores = scoredPairs.filter(p => p.score !== null).map(p => p.score as number);
    const aggregateScore = perQuestionScores.length > 0
      ? Math.round(perQuestionScores.reduce((a, b) => a + b, 0) / perQuestionScores.length)
      : null;

    // Build the summary prompt with full data (no truncation)
    const durationSec = session.endedAt
      ? Math.round((session.endedAt - session.startedAt) / 1000)
      : 0;

    // Format transcript
    const transcriptText = transcriptLines.length > 0
      ? transcriptLines
          .map(l => `${l.speaker}: ${l.text}`)
          .join("\n")
      : "(No transcript available)";

    // Format QA pairs with scores (now enriched with model answers + scores)
    const qaText = scoredPairs.length > 0
      ? scoredPairs
          .map((qa, i) => {
            let entry = `Q${i + 1}: ${qa.questionText}\nModel Answer: ${qa.modelAnswerText}`;
            if (qa.candidateAnswerText) {
              entry += `\nCandidate Answer: ${qa.candidateAnswerText}`;
            }
            if (qa.score !== null) {
              entry += `\nScore: ${qa.score}/100`;
            }
            if (qa.scoreRationale) {
              entry += `\nRationale: ${qa.scoreRationale}`;
            }
            return entry;
          })
          .join("\n\n")
      : "(No question-answer pairs recorded)";

    const fullPrompt = `Analyze this AI Interview Assistant session and provide a comprehensive performance assessment.

SESSION INFO:
- Duration: ${Math.floor(durationSec / 60)}m ${durationSec % 60}s
- Streams used: ${session.streamsUsed}
- Company: ${session.company || "General"}
- Stage: ${session.stage || "General practice"}
- Questions detected: ${scoredPairs.length}
- Transcript lines: ${transcriptLines.length}
${aggregateScore !== null ? `- Per-question average score: ${aggregateScore}/100 (use this to inform, and stay consistent with, the OVERALL SCORE)` : ""}

QUESTION-ANSWER PAIRS WITH SCORES:
${qaText}

FULL TRANSCRIPT:
${transcriptText.length > CHUNK_THRESHOLD_CHARS ? transcriptText.slice(0, CHUNK_THRESHOLD_CHARS) + "\n\n[Transcript truncated for length — see QA pairs above for structured data]" : transcriptText}

Based on the above, provide your assessment in this EXACT format:

OVERALL SCORE: X/100

STRENGTHS:
• (specific strength with example from the session)
• (specific strength with example)
• (specific strength with example)

WEAKNESSES:
• (specific weakness with actionable fix)
• (specific weakness with actionable fix)
• (specific weakness with actionable fix)

IMPROVEMENT SUGGESTIONS:
• (concrete, actionable suggestion)
• (concrete, actionable suggestion)
• (concrete, actionable suggestion)

KEY TAKEAWAY: (1 sentence bottom-line assessment)

Be direct and honest. Banking interviews are competitive. Score rigorously — 70+ means good, 80+ very strong, 90+ exceptional.`;

    const summaryStartTime = Date.now();
    console.log("[assistant-summary] Generating summary for session:", sessionId,
      "transcript chars:", transcriptText.length,
      "QA pairs:", qaPairs.length,
      "prompt chars:", fullPrompt.length,
      "retry:", currentRetryCount);

    // Generate summary via DeepSeek — will throw on failure
    const summaryText = await generateSummary(fullPrompt);

    const summaryElapsed = Date.now() - summaryStartTime;

    // Parse the structured response
    const scoreMatch = summaryText.match(/OVERALL\s+SCORE:\s*(\d+)/i);
    const overallScore = scoreMatch ? Math.min(100, Math.max(0, parseInt(scoreMatch[1], 10))) : null;

    const strengths = extractBulletSection(summaryText, "STRENGTHS");
    const weaknesses = extractBulletSection(summaryText, "WEAKNESSES");
    const improvementSuggestions = extractBulletSection(summaryText, "IMPROVEMENT SUGGESTIONS");

    // Detect failed parsing — if no score and no sections were extracted, the AI response was malformed
    if (overallScore === null && strengths.length === 0 && weaknesses.length === 0 && improvementSuggestions.length === 0) {
      console.error("[assistant-summary] Summary parsing failed — no score or sections found in AI response. Raw text:", summaryText.slice(0, 300));
      await updateSessionStatus(user.uid, sessionId, { summaryStatus: "failed" });
      return NextResponse.json(
        { error: "Summary generation produced unparseable output. Please retry.", detail: "AI response did not match expected format" },
        { status: 502 }
      );
    }

    const newRetryCount = currentRetryCount + 1;

    // Prefer the per-question average (grounded in model-answer comparison) as
    // the overall score when we have it; fall back to the LLM's holistic score.
    const finalOverall = aggregateScore ?? overallScore ?? 0;

    const summaryData = {
      overallScore: finalOverall,
      strengths: strengths.length > 0 ? strengths : ["Session completed — see full assessment for details"],
      weaknesses: weaknesses.length > 0 ? weaknesses : ["Review the full transcript for improvement opportunities"],
      improvementSuggestions: improvementSuggestions.length > 0 ? improvementSuggestions : ["Practice with more sessions to identify specific areas"],
      generatedAt: Date.now(),
    };

    // Persist summary — pass retryCount as the 4th argument
    await saveSummary(user.uid, sessionId, summaryData, newRetryCount);

    // Update session status
    await updateSessionStatus(user.uid, sessionId, { summaryStatus: "completed" });

    console.log("[assistant-summary] Summary saved for session:", sessionId,
      "score:", summaryData.overallScore,
      "elapsedMs:", summaryElapsed,
      "retry:", newRetryCount);

    return NextResponse.json({
      success: true,
      summary: { ...summaryData, retryCount: newRetryCount },
      perQuestion: scoredPairs.map(p => ({
        questionText: p.questionText,
        candidateAnswerText: p.candidateAnswerText,
        modelAnswerText: p.modelAnswerText,
        score: p.score,
        scoreRationale: p.scoreRationale,
      })),
      rawText: summaryText,
      modelUsed: "deepseek",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate summary";
    console.error("[assistant-summary] Error:", message);

    // Mark session as failed (try — don't block on this)
    try {
      const { sessionId } = await params;
      if (sessionId) {
        await updateSessionStatus(user.uid, sessionId, { summaryStatus: "failed" });
      }
    } catch {
      // Ignore — the main error is more important
    }

    return NextResponse.json(
      { error: "Summary generation failed. You can retry from the session history.", detail: message },
      { status: 500 }
    );
  }
}

// ── Helpers ────────────────────────────────────────────────

/**
 * Derive question/answer pairs from a stored transcript when the session has
 * no explicit qaPairs (e.g. retained sessions from the removed LiveKit Mock
 * Interview persisted only a transcript).
 * An Interviewer line that reads as a question opens a pair; subsequent
 * Candidate lines (until the next Interviewer question) form the answer.
 */
function deriveQaFromTranscript(lines: TranscriptLine[]): QaPair[] {
  const pairs: QaPair[] = [];
  let cur: { q: string; a: string[] } | null = null;
  let i = 0;
  const flush = () => {
    if (cur) {
      const answer = cur.a.join(" ").trim();
      pairs.push({
        questionText: cur.q,
        modelAnswerText: "",
        candidateAnswerText: answer || null,
        score: null,
        scoreRationale: null,
        detectedAt: Date.now() + i++,
      });
    }
  };
  for (const l of lines) {
    const text = (l.text || "").trim();
    if (!text) continue;
    if (l.speaker === "Interviewer" && detectQuestion(text)) {
      flush();
      cur = { q: text, a: [] };
    } else if (l.speaker === "Candidate" && cur) {
      cur.a.push(text);
    }
  }
  flush();
  return pairs;
}

/**
 * Model answer via the SAME 3-tier pipeline used for live hints: the shared RAG
 * service (quiz bank → vault → DeepSeek), with a plain-DeepSeek hint fallback
 * (Tier-3 equivalent) if the service is unreachable.
 */
async function getModelAnswer(question: string): Promise<string> {
  const ragUrl = getServerEnv("RAG_SERVICE_URL");
  if (ragUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      const res = await fetch(`${ragUrl.replace(/\/$/, "")}/rag/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const d = await res.json();
        if (d?.answer) return d.answer as string;
      }
    } catch {
      // fall through to hint fallback
    }
  }
  return generateHint(question).catch(() => "");
}

/**
 * For each pair: ensure a model answer (reuse existing if present), then score
 * the candidate's answer 1-100 against it via the shared generateScore() prompt.
 * Bounded/parallel; preserves input order. Skips scoring when there's no
 * candidate answer (question asked but not answered).
 */
async function scoreQuestions(pairs: QaPair[]): Promise<QaPair[]> {
  const rows = await Promise.all(
    pairs.map(async (p): Promise<QaPair | null> => {
      const q = (p.questionText || "").trim();
      if (!q) return null;
      const modelAnswerText =
        (p.modelAnswerText || "").trim() || (await getModelAnswer(q));
      let score = p.score ?? null;
      let scoreRationale = p.scoreRationale ?? null;
      const cand = (p.candidateAnswerText || "").trim();
      if (cand && score === null) {
        try {
          const r = await generateScore(q, cand, modelAnswerText || undefined);
          score = r.score;
          scoreRationale = r.rationale;
        } catch (e) {
          console.warn("[assistant-summary] per-question scoring failed:", e instanceof Error ? e.message : e);
        }
      }
      return {
        questionText: q,
        modelAnswerText: modelAnswerText || "",
        candidateAnswerText: cand || null,
        score,
        scoreRationale,
        detectedAt: p.detectedAt || Date.now(),
      };
    })
  );
  return rows.filter((r): r is QaPair => r !== null);
}

function extractBulletSection(text: string, heading: string): string[] {
  // Match heading followed by bullet points until the next heading or end
  const regex = new RegExp(`${heading}[:\\s]*\\n([\\s\\S]*?)(?=\\n[A-Z ]+:|$)`, "i");
  const match = text.match(regex);
  if (!match) return [];

  return match[1]
    .split("\n")
    .map(line => line.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter(line => line.length > 0);
}

// ============================================================
// InterviewBanker — DeepSeek AI Feedback Service
// Sends interview transcripts to DeepSeek for coaching feedback.
// DeepSeek AI feedback service for lower latency and cost.
// ============================================================

export interface FeedbackResult {
  overallScore: number;
  strengths: string[];
  improvements: string[];
  clarityAssessment: string;
  terminologyScore: number;
  structureScore: number;
  contentScore: number;
  detailedFeedback: string;
  recommendedQuestions: string[];
}

import { getServerEnv } from "@/lib/server-env";

const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";

// Resolve the key from the unified server reader so this path uses the
// SAME effective source as the WebSocket relay (which reads .env.local
// directly). Prevents the summary/live paths from drifting out of sync.
function getApiKey(): string {
  return getServerEnv("DEEPSEEK_API_KEY");
}

export function isDeepSeekConfigured(): boolean {
  return getApiKey().length > 10;
}

const HINT_SYSTEM_PROMPT = `You are an investment banking expert answering live interview questions. RULES:
- Give the DIRECT ANSWER. Not a hint. Not a framework. The actual answer.
- 2-4 short sentences. Include the formula if there is one.
- If the question is vague ("how do you calculate that?"), infer from context and give the most likely answer, then ask clarifying question.
- Never give structural advice. Never say "you should mention" or "consider discussing."
- If you don't know the specific answer, say so briefly and give the closest relevant information.
- Examples of GOOD answers:
  Q: "What's the formula for enterprise value?"
  A: "EV = Equity Value + Total Debt + Preferred Stock + Minority Interest - Cash."
  Q: "How do you calculate cost of equity?"
  A: "Use CAPM: Ke = Rf + β(Rm - Rf). Risk-free rate is the 10Y Treasury. Beta is the stock's volatility vs the market. Equity risk premium is typically 5-7%."
  Q: "Walk me through a DCF"
  A: "1) Project unlevered FCF for 5-10 years. 2) Calculate terminal value. 3) Discount both at WACC to PV. 4) Subtract net debt to get equity value."`;

const FEEDBACK_SYSTEM_PROMPT = `You are a senior investment banking interviewer with 15+ years of experience at Goldman Sachs and Morgan Stanley. You evaluate candidates' interview responses for finance roles.

Analyze the candidate's response and provide feedback in this exact JSON format:
{
  "overallScore": <0-100>,
  "strengths": ["<specific strength 1>", "<specific strength 2>", "<specific strength 3>"],
  "improvements": ["<specific improvement 1>", "<specific improvement 2>", "<specific improvement 3>"],
  "clarityAssessment": "<1-2 sentence assessment of communication clarity>",
  "terminologyScore": <0-100>,
  "structureScore": <0-100>,
  "contentScore": <0-100>,
  "detailedFeedback": "<2-3 paragraphs of detailed coaching feedback>",
  "recommendedQuestions": ["<related question 1>", "<related question 2>"]
}

Be honest and rigorous. Focus on: technical accuracy, clarity, logical structure, industry terminology.
Always provide specific, actionable improvements — never vague platitudes.`;

const SUMMARY_SYSTEM_PROMPT = `You are an expert interview coach evaluating a mock IB interview session and producing a rigorously scored assessment.

IMPORTANT: Follow the EXACT output format and section headings requested in the user's message — do not rename, add, or omit sections (callers parse specific headings such as STRENGTHS / WEAKNESSES / IMPROVEMENT SUGGESTIONS). Put each bullet on its own line starting with "• ".

If (and only if) the user's message does NOT specify a format, default to:
OVERALL SCORE: X/100
STRENGTHS: (3 "• " bullets)
WEAKNESSES: (3 "• " bullets)
IMPROVEMENT SUGGESTIONS: (3 "• " bullets)
KEY TAKEAWAY: (1 sentence)

Be direct and honest. Banking interviews are competitive. Score rigorously — 70+ means good, 80+ very strong, 90+ exceptional.`;

export async function generateSummary(prompt: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Summary unavailable — DeepSeek API key not configured.");
  }

  console.log("[DeepSeek] generateSummary called, prompt length:", prompt.length);
  const startTime = Date.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        max_tokens: 1500,
        temperature: 0.5,
        messages: [
          { role: "system", content: SUMMARY_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      const elapsed = Date.now() - startTime;
      const err = new Error(`DeepSeek Summary API error ${response.status}: ${errBody.slice(0, 300)}`);
      console.error("[DeepSeek] Summary API error:", { status: response.status, body: errBody.slice(0, 500), elapsedMs: elapsed });
      throw err;
    }

    const data = await response.json();
    const result = data.choices?.[0]?.message?.content?.trim();

    if (!result || result.length < 50) {
      throw new Error("DeepSeek returned empty or too-short summary response.");
    }

    const elapsed = Date.now() - startTime;
    console.log("[DeepSeek] generateSummary succeeded, result length:", result.length, "elapsedMs:", elapsed);
    return result;
  } catch (error) {
    clearTimeout(timeout);

    if (error instanceof DOMException && error.name === "AbortError") {
      const elapsed = Date.now() - startTime;
      console.error("[DeepSeek] Summary API timed out after 90s, elapsedMs:", elapsed);
      throw new Error("Summary generation failed — request timed out after 90 seconds.");
    }

    // Categorize network-layer failures so a TLS/cert problem (corp proxy) is
    // never again mistaken for a generic 503 / outage in the logs. Node's fetch
    // surfaces these as a TypeError with a `.cause` carrying a `.code`.
    const tls = classifyFetchError(error);
    if (tls) {
      console.error(`[DeepSeek] Summary NETWORK/TLS failure (${tls}) — this is a transport problem, not an API/auth error. ` +
        `If code is a *_CERT_* / *_SIGNATURE code, Node does not trust the (corp proxy) cert: ensure the dev server runs ` +
        `with --use-system-ca (npm run dev) or set NODE_EXTRA_CA_CERTS to the corp root CA.`, error);
      throw new Error(`Summary generation failed — network/TLS error (${tls}).`);
    }

    // Re-throw if it's already one of our Error objects
    if (error instanceof Error) {
      throw error;
    }

    console.error("[DeepSeek] Summary error:", error);
    throw new Error("Summary generation failed — unexpected error.");
  }
}

/**
 * Extract a stable code for a Node fetch/undici transport failure (TLS cert
 * errors, DNS, refused, reset, …). Returns null if it's not a transport error
 * (e.g. an HTTP error we already handled, or an app-level Error).
 */
function classifyFetchError(error: unknown): string | null {
  // Node fetch failures are TypeError("fetch failed") with a `cause`.
  const cause = (error as { cause?: unknown })?.cause;
  const code = (cause as { code?: string })?.code || (error as { code?: string })?.code;
  if (typeof code === "string" && code.length > 0) return code;
  if (error instanceof TypeError && /fetch failed/i.test(error.message)) return "FETCH_FAILED";
  return null;
}

// ── Answer Scoring ─────────────────────────────────────────

const SCORING_SYSTEM_PROMPT = `You are an expert investment banking interview scorer. Evaluate the candidate's answer against the question and reference answer.

Respond with EXACTLY this JSON format (no markdown, no code fences):
{"score": <0-100>, "rationale": "<2-3 sentence explanation: what was covered, what was missed, accuracy of technical claims>"}

Scoring rubric:
- 90-100: Complete, accurate, well-structured, uses correct terminology, includes specifics
- 80-89: Mostly complete and accurate, minor gaps or imprecision
- 70-79: Adequate but missing key points or has minor inaccuracies
- 60-69: Partial answer, notable gaps or inaccuracies
- 40-59: Significant gaps, vague, or partially incorrect
- 0-39: Mostly wrong, irrelevant, or no meaningful answer

Be rigorous. Banking interviews demand precision.`;

export interface ScoringResult {
  score: number;
  rationale: string;
}

export async function generateScore(
  questionText: string,
  candidateAnswerText: string,
  modelAnswerText?: string,
): Promise<ScoringResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("DeepSeek API key not configured — cannot score answer.");
  }

  const prompt = modelAnswerText
    ? `Question: "${questionText}"\n\nReference answer: "${modelAnswerText}"\n\nCandidate's answer: "${candidateAnswerText}"\n\nScore the candidate's answer against the reference.`
    : `Question: "${questionText}"\n\nCandidate's answer: "${candidateAnswerText}"\n\nScore the candidate's answer for completeness, accuracy, and structure.`;

  console.log("[DeepSeek] generateScore called, answer length:", candidateAnswerText.length);
  const startTime = Date.now();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        max_tokens: 300,
        temperature: 0.3,
        messages: [
          { role: "system", content: SCORING_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      const elapsed = Date.now() - startTime;
      console.error("[DeepSeek] Score API error:", { status: response.status, body: errBody.slice(0, 300), elapsedMs: elapsed });
      throw new Error(`DeepSeek Score API error ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim() || "";

    // Parse JSON from response (may have markdown fences)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Scoring response did not contain valid JSON.");
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const score = Math.min(100, Math.max(0, typeof parsed.score === "number" ? parsed.score : 0));
    const rationale = typeof parsed.rationale === "string" ? parsed.rationale : "No rationale provided.";

    const elapsed = Date.now() - startTime;
    console.log("[DeepSeek] generateScore succeeded, score:", score, "elapsedMs:", elapsed);

    return { score, rationale };
  } catch (error) {
    clearTimeout(timeout);

    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("Scoring request timed out after 30 seconds.");
    }

    // Re-throw if already our error
    if (error instanceof Error) {
      throw error;
    }

    throw new Error("Scoring failed — unexpected error.");
  }
}

export async function generateHint(question: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return getFallbackHint(question);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        max_tokens: 300,
        temperature: 0.3,
        messages: [
          { role: "system", content: HINT_SYSTEM_PROMPT },
          { role: "user", content: `Q: ${question}` },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error("[DeepSeek] Hint API error:", { status: response.status, body: errBody.slice(0, 500) });
      return getFallbackHint(question);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || getFallbackHint(question);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      console.error("[DeepSeek] Hint API timed out after 30s");
    } else {
      console.error("[DeepSeek] Hint generation error:", error);
    }
    return getFallbackHint(question);
  }
}

function getFallbackHint(question: string): string {
  const q = question.toLowerCase();

  // Discount rate / WACC / cost of capital
  if (q.includes("discount rate") || q.includes("wacc") || q.includes("cost of capital") || q.includes("discount"))
    return "WACC = (E/V × Ke) + (D/V × Kd × (1-t)). Ke via CAPM: Rf + β(Rm-Rf). Kd is after-tax cost of debt. Use target capital structure, not current. For private companies, use peer beta unlevered then re-levered.";
  if (q.includes("capm") || q.includes("beta") || q.includes("cost of equity"))
    return "CAPM: Ke = Rf + β(Rm-Rf). Rf = 10Y Treasury. β = covariance of stock vs market (unlever then re-lever for target structure). Equity risk premium typically 5-7%. For private companies, use industry peer betas.";
  if (q.includes("terminal value") || q.includes("perpetuity") || q.includes("exit multiple"))
    return "Two methods: 1) Perpetuity Growth: FCFn × (1+g)/(WACC-g) — use 2-3% long-term GDP growth. 2) Exit Multiple: EBITDA × comparable EV/EBITDA. Cross-check both. TV is typically 60-80% of total DCF value — sanity check it.";

  // DCF
  if (q.includes("dcf") || q.includes("discounted cash flow") || q.includes("intrinsic value"))
    return "1) Project unlevered FCF for 5-10 years. 2) Calculate WACC. 3) Discount FCFs + terminal value to PV. 4) Subtract net debt = equity value. Key: FCF = EBIT(1-t) + D&A - Capex - ΔNWC. Terminal value = 60-80% of total.";
  if (q.includes("fcf") || q.includes("free cash flow") || q.includes("unlevered"))
    return "Unlevered FCF = EBIT(1-t) + D&A - Capex - ΔNWC. Use 5-10 year projection. Key drivers: revenue growth, EBITDA margins, capex as % of revenue, NWC turnover. Sensitize growth vs WACC in a two-variable data table.";

  // LBO
  if (q.includes("lbo") || q.includes("leveraged buyout") || q.includes("irr") || q.includes("moic"))
    return "IRR = discount rate where NPV = 0. In LBO: 1) Entry (purchase price, debt/equity split) 2) Hold period (5 years, debt paydown, EBITDA growth) 3) Exit (EV/EBITDA multiple). Key: IRR driven by leverage, EBITDA growth, multiple expansion. MOIC = total return / equity invested.";
  if (q.includes("debt") || q.includes("leverage"))
    return "Senior debt (2.5-3x EBITDA), subordinated/mezzanine (+1-2x), equity = remainder. Total leverage typically 5-7x EBITDA. Structure: Term Loan A (amortizing), Term Loan B (bullet), bonds, seller notes. Key: interest coverage > 2x, fixed charge coverage > 1.2x.";

  // M&A
  if (q.includes("merger") || q.includes("m&a") || q.includes("acquisition") || q.includes("accretion"))
    return "Accretion/dilution: Compare pro-forma EPS vs standalone. Accretive if buyer P/E > target P/E (stock deal). 1) Purchase price allocation (write up assets, goodwill) 2) Synergies (revenue + cost) 3) Financing mix. DTL from asset write-up creates incremental D&A. Key driver: consideration mix.";
  if (q.includes("synergy") || q.includes("goodwill"))
    return "Goodwill = purchase price - fair value of net assets. Tested annually for impairment. Synergies: cost (headcount reduction, procurement, consolidation) and revenue (cross-sell, pricing power). Run-rate typically 2-3% of combined cost base. Phase in over 2-3 years with integration costs upfront.";

  // Valuation
  if (q.includes("valuation") || q.includes("enterprise value") || q.includes("tev") || q.includes("equity value"))
    return "EV = Equity Value + Debt + Preferred + NCI - Cash. TEV/EBITDA is most common multiple (capital-structure neutral). Equity value per share = (EV - net debt) / diluted shares. Key: use fully diluted shares (Treasury method for options).";
  if (q.includes("comparable") || q.includes("comp") || q.includes("multiple") || q.includes("precedent"))
    return "Comps: Find 5-10 similar public companies, calculate EV/EBITDA, P/E, EV/Revenue. Use LTM and NTM. Adjust for size, growth, margins. Precedents: same but for M&A transactions — typically higher multiples (include control premium). Both provide market-based valuation range.";

  // Accounting
  if (q.includes("three statement") || q.includes("3 statement") || q.includes("financial statement"))
    return "1) Income Statement → Net Income. 2) Net Income flows to Cash Flow Statement top line. 3) Cash Flow changes feed Balance Sheet. 4) Balance Sheet must balance (A = L + E). Key links: D&A from PP&E schedule, interest from debt schedule, dividends from retained earnings.";
  if (q.includes("ebitda") || q.includes("ebit"))
    return "EBITDA = Revenue - COGS - SG&A + D&A. EBIT = EBITDA - D&A. EBITDA margin = EBITDA/Revenue. Key adjustments: stock-based comp, one-time items, restructuring. Enterprise value multiples typically use EBITDA (pre-interest, pre-tax).";
  if (q.includes("depreciation") || q.includes("amortization"))
    return "D&A is non-cash expense. Straight-line: (Cost - Salvage)/Useful Life. Accelerated: MACRS (US) or declining balance. Depreciation = PP&E/asset. Amortization = intangibles (finite life). D&A reduces EBIT but added back in Cash Flow (non-cash). Zero impact on cash, reduces net income and assets.";

  // Behavioral
  if (q.includes("walk me through") && (q.includes("resume") || q.includes("cv") || q.includes("background")))
    return "60-90 seconds: Education → Early career highlight → Recent/most relevant experience → Why this role. Mention 2-3 quantified achievements. End with why you're interested. Practice: time yourself, record video, cut filler words.";
  if (q.includes("why") && (q.includes("banking") || q.includes("investment bank") || q.includes("this firm")))
    return "Three reasons specific to firm: 1) Deal flow/industry focus (name recent deals) 2) Culture/people (reference actual conversations) 3) Learning/growth (analyst program, staffing model). Never say 'great platform' or 'brand name' — be specific.";
  if (q.includes("strength") || q.includes("weakness"))
    return "Strengths: Pick 2 that fit IB — analytical, detail-oriented, work ethic, team player. Give 1 example each. Weakness: Real but fixable — 'I sometimes dive too deep into details before stepping back' or 'public speaking — I joined Toastmasters.' Never fake — interviewers hear it 20x/day.";
  if (q.includes("deal") || q.includes("transaction") || q.includes("pitch"))
    return "Structure: 1) Situation (company, industry, context) 2) Key metrics (EV, revenue, EBITDA, multiples) 3) Your role and contribution 4) Outcome. Use numbers: '$500M EV, 12x EBITDA, 15% premium to unaffected.' Show you understand WHY the deal made sense.";

  // Catch-all: try to extract the actual topic from the question
  // Extract key nouns from the question
  const words = q.split(/\s+/).filter(w => w.length > 3);
  const financeTerms = words.filter(w =>
    ["revenue","ebitda","income","margin","growth","cash","debt","equity","asset","capital","rate","bond","stock","share","price","value","cost","tax","risk","beta","wacc","capm","dcf","lbo","irr","npv","interest","dividend","depreciation","amortization","goodwill","synergy","accretion","dilution","premium","discount","inflation","currency","exchange","treasury","libor","sofr","spread","yield","coupon","return","investment","portfolio","hedge","derivative","option","future","swap","forward","private","public","institution","regulatory","compliance"].includes(w)
  );
  if (financeTerms.length > 0) {
    return `This question relates to: ${financeTerms.join(", ")}. For a specific answer, include the exact term (e.g. "what is DCF" or "walk me through LBO"). The AI will then provide the precise formula or steps.`;
  }

  return "Unable to generate a specific hint from this transcript. Please rephrase the question more clearly, or include finance terms like DCF, WACC, LBO, M&A, CAPM, etc. The AI needs a complete question to provide a targeted answer.";
}

export async function generateNote(text: string): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) return "";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        max_tokens: 200,
        temperature: 0.3,
        messages: [
          { role: "system", content: "Extract 2-3 key bullet points from the candidate's response. Use ✅ for strengths and ⚠️ for concerns. Be concise." },
          { role: "user", content: `Candidate response: "${text}"\n\nExtract key points:` },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error("[DeepSeek] Note API error:", { status: response.status, body: errBody.slice(0, 500) });
      return "";
    }
    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || "";
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      console.error("[DeepSeek] Note API timed out after 30s");
    } else {
      console.error("[DeepSeek] Note generation error:", error);
    }
    return "";
  }
}

export async function generateFeedback(
  transcript: string,
  question: string,
  category: string,
  difficulty: string
): Promise<FeedbackResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return getFallbackFeedback(question, category);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        max_tokens: 2000,
        temperature: 0.4,
        messages: [
          { role: "system", content: FEEDBACK_SYSTEM_PROMPT },
          { role: "user", content: `Question (${category}, ${difficulty} level): "${question}"\n\nCandidate's response transcript: "${transcript}"\n\nPlease analyze this response and provide structured feedback.` },
        ],
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      console.error("[DeepSeek] Feedback API error:", { status: response.status, body: errBody.slice(0, 500) });
      return getFallbackFeedback(question, category);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        overallScore: parsed.overallScore || 70,
        strengths: parsed.strengths || ["Good attempt"],
        improvements: parsed.improvements || ["Practice structuring your answer"],
        clarityAssessment: parsed.clarityAssessment || "Communication was adequate",
        terminologyScore: parsed.terminologyScore || 65,
        structureScore: parsed.structureScore || 65,
        contentScore: parsed.contentScore || 65,
        detailedFeedback: parsed.detailedFeedback || text,
        recommendedQuestions: parsed.recommendedQuestions || [],
      };
    }

    return getFallbackFeedback(question, category);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      console.error("[DeepSeek] Feedback API timed out after 30s");
    } else {
      console.error("[DeepSeek] Feedback generation error:", error);
    }
    return getFallbackFeedback(question, category);
  }
}

function getFallbackFeedback(question: string, category: string): FeedbackResult {
  return {
    overallScore: 72,
    strengths: [
      "You attempted to answer the question directly",
      "You showed willingness to engage with the material",
      "You maintained a professional tone throughout",
    ],
    improvements: [
      "Structure your answer using frameworks (e.g., 'First, Second, Finally')",
      "Use more specific finance terminology relevant to the question",
      "Quantify your points where possible — numbers are more convincing",
    ],
    clarityAssessment: "Your communication was generally clear but could benefit from a more structured approach with clearer signposting.",
    terminologyScore: 65,
    structureScore: 60,
    contentScore: 68,
    detailedFeedback: `This was a solid attempt at answering a ${category} question. To improve: (1) Start with a direct answer before elaborating; (2) Use specific examples or data points; (3) End with a concise summary. In banking interviews, structure and precision matter as much as content.`,
    recommendedQuestions: [
      "Walk me through a DCF valuation",
      "What are the key drivers of IRR in an LBO?",
    ],
  };
}

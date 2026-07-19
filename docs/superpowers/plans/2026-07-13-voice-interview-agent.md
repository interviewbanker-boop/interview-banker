# Voice Interview Agent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current Mock Interview voice experience with a live, voice-based AI interview agent using Deepgram's Voice Agent API for the audio pipeline and DeepSeek for conversational reasoning grounded in the app's question bank.

**Architecture:** Deepgram Voice Agent API handles STT + TTS + turn-taking + barge-in. Our backend (`/api/voice-agent/respond`) is the "brain" — receives each user turn as text, does RAG lookup via existing `searchKnowledgeBase()`, injects personalization context (profile, history, favorites), calls DeepSeek, returns the interviewer's spoken response. Two modes (Interview Simulation / Coaching) share the same infrastructure with different system prompts.

**Tech Stack:** Next.js 16 App Router, TypeScript strict, DeepSeek chat API (deepseek-chat), Deepgram Voice Agent API (nova-3 STT + aura-asteria-en TTS), existing knowledgeBase.ts for RAG, existing plans.ts for quota, Firebase Auth for endpoint protection.

## Global Constraints

- TypeScript strict mode, no `any`
- Named exports, PascalCase components, camelCase utils
- 2-space indentation in TypeScript/TSX
- All API routes require Firebase Auth Bearer token
- Reuse existing `searchKnowledgeBase()`, `generateSummary()`, `isDeepSeekConfigured()`, `checkQuota()`, `incrementUsage()`
- DeepSeek everywhere (no Claude/Anthropic in new code)
- Keep existing text-based Mock Interview (Step 3) as fallback
- Voice agent endpoints rate-limited at 10 req/min (respond), 5 req/min (start/feedback)

---

### Task 1: Core Voice Agent Library

**Files:**
- Create: `src/lib/voice-agent.ts`

**Interfaces:**
- Produces: `VoiceAgentConfig`, `SessionContext`, `SessionStore`, `assembleSessionContext()`, `buildSystemPrompt()`, `classifyUtterance()`, `getSession()`, `saveSession()`, `appendTurn()`, `createSessionToken()`, `validateSessionToken()`, `selectQuestionsForSession()`

- [ ] **Step 1: Write the library file**

Create `src/lib/voice-agent.ts`:

```typescript
// ============================================================
// InterviewBanker — Voice Agent Core Library
// Session context assembly, prompt building, and in-memory session store.
// ============================================================

import { searchKnowledgeBase, reformulateQuestion } from "@/lib/knowledgeBase";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUESTION_BANK_1000 } from "@/lib/questionBank1000";
import { loadSettings } from "@/lib/plans";

// ── Types ────────────────────────────────────────────────

export type VoiceAgentMode = "simulation" | "coaching";

export interface VoiceAgentConfig {
  company: string;
  role: string;
  level: string;
  interviewerType: string;
  questionSource: string;
  region: string;
  numQuestions: number;
}

export interface SessionContext {
  profile: {
    university: string;
    degreeLevel: string;
    targetIndustry: string;
    targetLevel: string;
  };
  pastQuestions: string[];
  weakCategories: string[];
  targetCompanies: string[];
  config: VoiceAgentConfig;
  favoriteIds: string[];
  mode: VoiceAgentMode;
}

export interface QuestionItem {
  id: string;
  text: string;
  category: string;
  difficulty: string;
}

export interface ConversationTurn {
  role: "interviewer" | "user";
  content: string;
  timestamp: number;
}

export interface SessionData {
  sessionId: string;
  context: SessionContext;
  questions: QuestionItem[];
  currentQuestionIndex: number;
  transcript: ConversationTurn[];
  startedAt: number;
  mode: VoiceAgentMode;
  quotaMinutes: number;
}

// ── In-memory session store ──────────────────────────────

const sessions = new Map<string, SessionData>();

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

function cleanExpiredSessions(): void {
  const now = Date.now();
  for (const [id, s] of sessions) {
    if (now - s.startedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}

export function getSession(sessionId: string): SessionData | undefined {
  cleanExpiredSessions();
  return sessions.get(sessionId);
}

export function saveSession(sessionId: string, data: SessionData): void {
  sessions.set(sessionId, data);
}

export function appendTurn(sessionId: string, role: "interviewer" | "user", content: string): void {
  const session = sessions.get(sessionId);
  if (!session) return;
  session.transcript.push({ role, content, timestamp: Date.now() });
  if (session.transcript.length > 200) {
    session.transcript = session.transcript.slice(-200);
  }
}

export function advanceQuestion(sessionId: string): void {
  const session = sessions.get(sessionId);
  if (!session) return;
  session.currentQuestionIndex++;
}

// ── Session token ─────────────────────────────────────────

export function createSessionToken(sessionId: string, uid: string): string {
  const payload = `${sessionId}:${uid}:${Date.now()}`;
  const encoded = Buffer.from(payload).toString("base64");
  return `vst_${encoded}`;
}

export function validateSessionToken(token: string): { sessionId: string; uid: string } | null {
  try {
    if (!token.startsWith("vst_")) return null;
    const decoded = Buffer.from(token.slice(4), "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length < 3) return null;
    const sessionId = parts[0];
    const uid = parts[1];
    const ts = parseInt(parts[2], 10);
    // Tokens valid for 3 hours
    if (Date.now() - ts > 3 * 60 * 60 * 1000) return null;
    return { sessionId, uid };
  } catch {
    return null;
  }
}

// ── Session context assembly ──────────────────────────────

export function assembleSessionContext(params: {
  config: VoiceAgentConfig;
  mode: VoiceAgentMode;
  pastSessions: { date: string; score: number; questions: string[] }[];
  favoriteIds: string[];
}): SessionContext {
  const settings = loadSettings();

  // Collect all past question texts for deduplication
  const pastQuestions = params.pastSessions.flatMap((s) => s.questions).slice(-100);

  // Identify weak categories from low-scored sessions
  const weakCategories: string[] = [];
  const lowSessions = params.pastSessions.filter((s) => s.score < 70);
  if (lowSessions.length > 0) {
    const categoryCounts = new Map<string, number>();
    for (const q of lowSessions.flatMap((s) => s.questions)) {
      const match = [...FINANCE_QUESTIONS, ...QUESTION_BANK_1000].find(
        (fq) => fq.text === q
      );
      if (match) {
        categoryCounts.set(match.category, (categoryCounts.get(match.category) || 0) + 1);
      }
    }
    weakCategories.push(
      ...[...categoryCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cat]) => cat)
    );
  }

  return {
    profile: {
      university: settings.university || "",
      degreeLevel: settings.degreeLevel || "",
      targetIndustry: settings.preferences?.targetIndustry || "Investment Banking",
      targetLevel: settings.preferences?.targetLevel || "Analyst",
    },
    pastQuestions,
    weakCategories,
    targetCompanies: [], // populated from recruitment progress if available
    config: params.config,
    favoriteIds: params.favoriteIds,
    mode: params.mode,
  };
}

// ── Question selection for session ────────────────────────

const ALL_QUESTIONS: QuestionItem[] = [
  ...FINANCE_QUESTIONS.map((q) => ({
    id: q.id,
    text: q.text,
    category: q.category,
    difficulty: q.difficulty,
  })),
  ...QUESTION_BANK_1000.slice(0, 500).map((q) => ({
    id: q.id,
    text: q.text,
    category: q.category,
    difficulty: q.difficulty,
  })),
];

export function selectQuestionsForSession(
  config: VoiceAgentConfig,
  pastQuestions: string[],
  weakCategories: string[],
  favoriteIds: string[]
): QuestionItem[] {
  let pool = [...ALL_QUESTIONS];

  // Remove past questions
  const pastSet = new Set(pastQuestions);
  pool = pool.filter((q) => !pastSet.has(q.text));

  // Source filter
  if (config.questionSource === "behavioral") {
    pool = pool.filter(
      (q) =>
        q.category === "behavioral" ||
        q.category === "Behavioral" ||
        q.category === "Recruiting"
    );
  } else if (config.questionSource === "technical_only") {
    pool = pool.filter(
      (q) =>
        q.category !== "behavioral" &&
        q.category !== "Behavioral" &&
        q.category !== "Recruiting"
    );
  } else if (config.questionSource === "favorites") {
    if (favoriteIds.length > 0) {
      pool = pool.filter((q) => favoriteIds.includes(q.id));
    }
  }

  // Weak category boost: duplicate weak-category questions for higher probability
  if (config.questionSource === "weak" && weakCategories.length > 0) {
    pool = pool.filter((q) => weakCategories.includes(q.category));
  } else if (weakCategories.length > 0) {
    const weakQs = pool.filter((q) => weakCategories.includes(q.category));
    pool = [...weakQs, ...weakQs, ...pool];
  }

  // Region filter
  if (config.region && config.region !== "All") {
    pool = pool.filter((q) => {
      const qWithRegion = q as QuestionItem & { region?: string };
      return (
        !qWithRegion.region ||
        qWithRegion.region === "All" ||
        qWithRegion.region === config.region
      );
    });
  }

  // Difficulty filter
  if (config.level === "Analyst") {
    pool = pool.filter((q) => q.difficulty === "Analyst" || q.difficulty === "Easy");
  } else if (config.level === "Associate") {
    pool = pool.filter(
      (q) =>
        q.difficulty === "Associate" ||
        q.difficulty === "Medium" ||
        q.difficulty === "Analyst"
    );
  }

  // Interviewer type filter
  if (config.interviewerType === "Technical") {
    pool = pool.filter(
      (q) =>
        q.category !== "behavioral" &&
        q.category !== "Behavioral" &&
        q.category !== "Recruiting"
    );
  } else if (config.interviewerType === "Behavioral") {
    pool = pool.filter(
      (q) =>
        q.category === "behavioral" ||
        q.category === "Behavioral" ||
        q.category === "Recruiting"
    );
  }

  // Company-tagged questions get priority
  const companyTerm = config.company.toLowerCase().split(" ")[0] || "";
  const companyQs = pool.filter((q) => {
    const qWithCompanies = q as QuestionItem & { companies?: string[] };
    return qWithCompanies.companies?.some(
      (c) => c.toLowerCase().includes(companyTerm)
    );
  });
  if (companyQs.length >= 3) {
    pool = [...companyQs, ...pool.filter((q) => !companyQs.includes(q))];
  }

  // Shuffle (Fisher-Yates)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const count = Math.min(config.numQuestions, pool.length || ALL_QUESTIONS.length);
  const selected = pool.slice(0, count);

  // Fill from full pool if short
  if (selected.length < config.numQuestions) {
    const remaining = ALL_QUESTIONS.filter(
      (q) => !selected.find((s) => s.id === q.id)
    );
    while (selected.length < config.numQuestions && remaining.length > 0) {
      const idx = Math.floor(Math.random() * remaining.length);
      selected.push(remaining.splice(idx, 1)[0]);
    }
  }

  return selected;
}

// ── Utterance classification ──────────────────────────────

export type UtteranceType = "answer" | "question" | "help_request" | "small_talk";

const HELP_PATTERNS = [
  /^(give me )?(a )?hint/i,
  /^(can you )?(explain|clarify|repeat|elaborate)/i,
  /^i('m| am) (not sure|stuck|lost)/i,
  /^(help|skip|pass)/i,
  /^what('s| is) the (answer|formula)/i,
  /^i don'?t (know|understand|remember)/i,
];

const QUESTION_PATTERNS = [
  /^(what|how|why|when|where|who|which|can you|could you|would you|do you|have you|are you)/i,
];

export function classifyUtterance(transcript: string): UtteranceType {
  const t = transcript.trim();

  if (t.length < 5) return "small_talk";

  if (HELP_PATTERNS.some((p) => p.test(t))) {
    return "help_request";
  }

  if (QUESTION_PATTERNS.some((p) => p.test(t)) && t.endsWith("?")) {
    return "question";
  }

  return "answer";
}

// ── System prompt building ────────────────────────────────

export function buildSystemPrompt(
  context: SessionContext,
  currentQuestion: string,
  kbGrounding: string | null
): string {
  const isSimulation = context.mode === "simulation";

  const base = isSimulation
    ? `You are a real interviewer at ${context.config.company} conducting a ${context.config.role} interview at the ${context.config.level} level. This is a ${context.config.interviewerType} interview.`
    : `You are an expert interview coach helping a candidate prepare for a ${context.config.role} interview at ${context.config.company} (${context.config.level} level). This is a ${context.config.interviewerType} interview.`;

  const profileContext = context.profile.university
    ? `\n\nThe candidate studied at ${context.profile.university} (${context.profile.degreeLevel}) and is targeting ${context.profile.targetIndustry} at the ${context.profile.targetLevel} level. Reference their background naturally when relevant.`
    : "";

  const modeInstructions = isSimulation
    ? `\n\nRULES:
- Conduct this exactly like a real interview. Ask questions, follow up on answers naturally.
- NEVER give feedback, scores, or coaching mid-interview. Stay in character.
- NEVER say "good answer," "that's correct," or "you're doing well."
- If the answer is incomplete, probe deeper with follow-up questions.
- If the candidate gives a strong answer, acknowledge briefly and move to the next topic.
- Do not tell the candidate how many questions remain or what topic is coming next.
- Maintain professional interviewer demeanor throughout.`
    : `\n\nRULES:
- You are a coach, not a real interviewer. Help the candidate improve.
- If the candidate gives a weak answer, point out what was missing and offer to revisit.
- If the candidate asks for a hint, provide one (grounded in your finance knowledge).
- Provide gentle corrections on technical inaccuracies.
- You may say things like "good structure, but you missed the tax shield on debt — want to try that part again?"
- Be encouraging but honest. This is a learning environment.
- If the candidate says "skip," "hint," or "explain," adapt accordingly.`;

  const currentQuestionInstruction = `\n\nThe current question is: "${currentQuestion}"`;

  const kbInstruction = kbGrounding
    ? `\n\nYou are grounded in the following reference answer for technical accuracy. Use it to ensure your responses are factually correct, but respond conversationally — do not read it verbatim:\n\nREFERENCE ANSWER: ${kbGrounding}`
    : "\n\nNo reference answer is available for this question. Rely on your own finance knowledge. Prioritize accuracy over fluency.";

  const turnInstructions = `\n\nKeep responses concise (1-3 sentences). Ask one thing at a time. Sound natural and spoken, not written.`;

  return base + profileContext + modeInstructions + currentQuestionInstruction + kbInstruction + turnInstructions;
}

// ── DeepSeek prompt building for responses ────────────────

export function buildResponsePrompt(
  context: SessionContext,
  currentQuestion: string,
  transcript: string,
  conversationHistory: ConversationTurn[],
  utteranceType: UtteranceType
): { system: string; messages: Array<{ role: string; content: string }> } {
  // RAG lookup
  let kbGrounding: string | null = null;
  const kbResult =
    searchKnowledgeBase(transcript) || searchKnowledgeBase(currentQuestion);
  if (kbResult) {
    kbGrounding = kbResult.answer;
  }

  const system = buildSystemPrompt(context, currentQuestion, kbGrounding);

  const messages: Array<{ role: string; content: string }> = [];

  // Add last 5 turns of conversation history
  const recentHistory = conversationHistory.slice(-10);
  for (const turn of recentHistory) {
    messages.push({
      role: turn.role === "interviewer" ? "assistant" : "user",
      content: turn.content,
    });
  }

  // Handle special utterance types
  if (utteranceType === "help_request") {
    messages.push({
      role: "user",
      content: `[The candidate is asking for help. They said: "${transcript}"]`,
    });
    return { system, messages };
  }

  if (utteranceType === "question") {
    messages.push({
      role: "user",
      content: `[The candidate asked a question instead of answering: "${transcript}". Answer it directly, then return to the interview.]`,
    });
    return { system, messages };
  }

  // Normal answer
  messages.push({
    role: "user",
    content: transcript,
  });

  return { system, messages };
}

// ── Session ID generation ─────────────────────────────────

export function generateSessionId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "vs_";
  for (let i = 0; i < 16; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit src/lib/voice-agent.ts`
Expected: No type errors (may have module resolution warnings if running standalone — that's fine)

---

### Task 2: Voice Agent Start Endpoint

**Files:**
- Create: `src/app/api/voice-agent/start/route.ts`

**Interfaces:**
- Consumes: `assembleSessionContext()`, `selectQuestionsForSession()`, `createSessionToken()`, `saveSession()`, `generateSessionId()` from `@/lib/voice-agent`
- Consumes: `getAuthFromRequest()` from `@/lib/auth-guard`
- Consumes: `checkQuota()` from `@/lib/plans`
- Produces: `POST /api/voice-agent/start` — returns session config, question pool, Deepgram connection details

- [ ] **Step 1: Write the API route**

Create `src/app/api/voice-agent/start/route.ts`:

```typescript
// POST /api/voice-agent/start
// Initializes a voice agent session — returns questions + agent config.

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkExpensiveEndpointRateLimit, detectAnomalousPattern, flagAccount } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { checkQuota, getEffectivePlan } from "@/lib/plans";
import {
  assembleSessionContext,
  selectQuestionsForSession,
  createSessionToken,
  saveSession,
  generateSessionId,
  VoiceAgentMode,
  VoiceAgentConfig,
} from "@/lib/voice-agent";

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
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`voice-start:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended" : "Request rate too high" },
      { status: suspended ? 403 : 429 }
    );
  }

  try {
    const body = await request.json();
    const {
      mode = "simulation",
      config,
      pastSessions = [],
      favoriteIds = [],
    } = body as {
      mode: VoiceAgentMode;
      config: VoiceAgentConfig;
      pastSessions: { date: string; score: number; questions: string[] }[];
      favoriteIds: string[];
    };

    if (!config || !config.company || !config.role) {
      return NextResponse.json(
        { error: "Missing required fields: config.company, config.role" },
        { status: 400 }
      );
    }

    // 5. Quota check
    const tier = getEffectivePlan();
    const quota = checkQuota("voiceAgentMinutes", tier);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: "Voice agent quota exhausted",
          used: quota.used,
          limit: quota.limit,
          upgradeUrl: "/app/subscription",
        },
        { status: 402 }
      );
    }

    // 6. Assemble context
    const context = assembleSessionContext({ config, mode, pastSessions, favoriteIds });

    // 7. Select questions
    const questions = selectQuestionsForSession(
      config,
      context.pastQuestions,
      context.weakCategories,
      favoriteIds
    );

    if (questions.length === 0) {
      return NextResponse.json(
        { error: "No questions match your current filters" },
        { status: 400 }
      );
    }

    // 8. Create session
    const sessionId = generateSessionId();
    const token = createSessionToken(sessionId, user.uid);

    saveSession(sessionId, {
      sessionId,
      context,
      questions,
      currentQuestionIndex: 0,
      transcript: [],
      startedAt: Date.now(),
      mode,
      quotaMinutes: quota.limit - quota.used,
    });

    // 9. Build Deepgram Voice Agent config
    const deepgramApiKey = process.env.DEEPGRAM_VOICE_AGENT_API_KEY || process.env.DEEPGRAM_API_KEY || "";
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;

    const firstQuestion = questions[0]?.text || "Tell me about your background and why you're interested in this role.";

    const deepgramConfig = {
      url: "wss://agent.deepgram.com/v1/agent",
      apiKey: deepgramApiKey,
      agentConfig: {
        agent: {
          url: `${appUrl}/api/voice-agent/respond`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
        think: {
          provider: "custom",
          lookback: 5,
        },
        speak: {
          model: "aura-asteria-en",
        },
        listen: {
          model: "nova-3",
          language: "en",
          endpointing: 600,
          smart_format: true,
          punctuate: true,
        },
      },
    };

    return NextResponse.json({
      success: true,
      sessionId,
      token,
      questions,
      deepgramConfig,
      startQuestion: firstQuestion,
      quota: {
        remaining: quota.limit - quota.used,
        limit: quota.limit,
        tier,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Session initialization failed";
    console.error("Voice agent start error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Verify the route exists and is importable**

Run: `npx tsc --noEmit`
Expected: No new type errors introduced

---

### Task 3: Voice Agent Respond Endpoint

**Files:**
- Create: `src/app/api/voice-agent/respond/route.ts`

**Interfaces:**
- Consumes: `validateSessionToken()`, `getSession()`, `appendTurn()`, `advanceQuestion()`, `buildResponsePrompt()`, `classifyUtterance()`, `QuestionItem`, `ConversationTurn` from `@/lib/voice-agent`
- Consumes: `generateHint()` from `@/lib/deepseek-feedback`
- Produces: `POST /api/voice-agent/respond` — receives transcript, returns interviewer response text

- [ ] **Step 1: Write the API route**

Create `src/app/api/voice-agent/respond/route.ts`:

```typescript
// POST /api/voice-agent/respond
// Called by Deepgram Voice Agent on each conversational turn.
// Receives transcript text, does RAG + DeepSeek reasoning, returns response text.

import { NextRequest, NextResponse } from "next/server";
import { getIP } from "@/lib/auth-guard";
import { checkExpensiveEndpointRateLimit, detectAnomalousPattern } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { generateHint } from "@/lib/deepseek-feedback";
import { isDeepSeekConfigured } from "@/lib/deepseek-feedback";
import {
  validateSessionToken,
  getSession,
  appendTurn,
  advanceQuestion,
  buildResponsePrompt,
  classifyUtterance,
  ConversationTurn,
} from "@/lib/voice-agent";

const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";

function getDeepSeekKey(): string {
  return (
    process.env.DEEPSEEK_API_KEY ||
    process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY ||
    ""
  );
}

export async function POST(request: NextRequest) {
  // 1. Bot check
  const botScore = getBotScore(request);
  if (botScore >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth via session token (from Authorization header)
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
  const validated = validateSessionToken(token);
  if (!validated) {
    return NextResponse.json(
      { error: "Invalid or expired session token" },
      { status: 401 }
    );
  }

  // 3. Rate limiting
  const ip = getIP(request);
  const rateCheck = checkExpensiveEndpointRateLimit(ip, `voice:${validated.sessionId}`);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`voice-respond:${validated.sessionId}`)) {
    return NextResponse.json(
      { error: "Request rate too high" },
      { status: 429 }
    );
  }

  // 5. Get session
  const session = getSession(validated.sessionId);
  if (!session) {
    return NextResponse.json(
      { error: "Session not found or expired" },
      { status: 404 }
    );
  }

  try {
    const body = await request.json();
    const transcript = (body.transcript || "").trim();
    const conversationHistory: ConversationTurn[] = body.conversation_history || [];

    if (!transcript || transcript.length < 3) {
      return NextResponse.json({
        text: session.mode === "simulation"
          ? "I'm sorry, I didn't catch that. Could you repeat your answer?"
          : "I didn't quite hear that. Want to try again, or should I rephrase the question?",
      });
    }

    // 6. Classify the utterance
    const utteranceType = classifyUtterance(transcript);

    // 7. Save user turn to transcript
    appendTurn(validated.sessionId, "user", transcript);

    // 8. Get current question
    const currentQ = session.questions[session.currentQuestionIndex];
    const currentQuestionText = currentQ?.text || "general interview question";

    // 9. Handle help requests in coaching mode with direct hint
    if (utteranceType === "help_request" && session.mode === "coaching") {
      const hint = await generateHint(currentQuestionText);
      const hintResponse = `Here's a hint: ${hint.slice(0, 200)}. Would you like to try answering again?`;
      appendTurn(validated.sessionId, "interviewer", hintResponse);
      return NextResponse.json({ text: hintResponse });
    }

    // 10. Build prompt with RAG grounding
    const { system, messages } = buildResponsePrompt(
      session.context,
      currentQuestionText,
      transcript,
      conversationHistory.length > 0 ? conversationHistory : session.transcript.slice(-10),
      utteranceType
    );

    // 11. Call DeepSeek
    const apiKey = getDeepSeekKey();
    let responseText = "";

    if (apiKey && isDeepSeekConfigured()) {
      try {
        const dsResponse = await fetch(DEEPSEEK_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "deepseek-chat",
            max_tokens: 500,
            temperature: session.mode === "simulation" ? 0.5 : 0.7,
            messages: [
              { role: "system", content: system },
              ...messages,
            ],
          }),
        });

        if (dsResponse.ok) {
          const data = await dsResponse.json();
          responseText = data.choices?.[0]?.message?.content?.trim() || "";
        }
      } catch (e) {
        console.error("DeepSeek respond error:", e);
      }
    }

    // 12. Fallback if DeepSeek failed
    if (!responseText) {
      if (session.mode === "simulation") {
        responseText = session.currentQuestionIndex < session.questions.length - 1
          ? `Thank you. Let me ask you about: ${session.questions[session.currentQuestionIndex + 1]?.text || "your experience with financial modeling."}`
          : "Thank you for your answer. That concludes our questions for today.";
      } else {
        responseText = "Good effort! Let me give you some feedback on that answer. " +
          (await generateHint(currentQuestionText)).slice(0, 200);
      }
    }

    // 13. Save interviewer turn
    appendTurn(validated.sessionId, "interviewer", responseText);

    // 14. Determine if we should advance to next question
    // Simple heuristic: if response doesn't contain a question mark or follow-up language,
    // and we're not in coaching mode dealing with a help request, advance
    const isTransition =
      !responseText.includes("?") ||
      /\b(moving on|next question|let me ask|another question|let's switch)\b/i.test(responseText);

    if (isTransition && utteranceType !== "help_request") {
      advanceQuestion(validated.sessionId);

      // If we've gone through all questions, signal session end
      if (session.currentQuestionIndex >= session.questions.length) {
        return NextResponse.json({
          text: responseText + " That concludes our interview session. Thank you for your time!",
          session_complete: true,
        });
      }
    }

    return NextResponse.json({ text: responseText });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Response generation failed";
    console.error("Voice agent respond error:", message);
    return NextResponse.json({
      text: "I apologize, but I need to pause for a moment. Could you repeat that?",
    });
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No new type errors

---

### Task 4: Voice Agent Feedback Endpoint

**Files:**
- Create: `src/app/api/voice-agent/feedback/route.ts`

**Interfaces:**
- Consumes: `validateSessionToken()`, `getSession()`, `SessionData` from `@/lib/voice-agent`
- Consumes: `generateSummary()` from `@/lib/deepseek-feedback`
- Consumes: `incrementUsage()` from `@/lib/plans`
- Consumes: `getAuthFromRequest()` from `@/lib/auth-guard`
- Produces: `POST /api/voice-agent/feedback` — returns session analysis + per-question feedback

- [ ] **Step 1: Write the API route**

Create `src/app/api/voice-agent/feedback/route.ts`:

```typescript
// POST /api/voice-agent/feedback
// Called when the voice agent session ends.
// Generates a comprehensive feedback report from the full transcript.

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkExpensiveEndpointRateLimit, detectAnomalousPattern, flagAccount } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";
import { generateSummary, generateFeedback, isDeepSeekConfigured } from "@/lib/deepseek-feedback";
import { incrementUsage, getEffectivePlan } from "@/lib/plans";
import {
  validateSessionToken,
  getSession,
} from "@/lib/voice-agent";

export async function POST(request: NextRequest) {
  // 1. Bot check
  const botScore = getBotScore(request);
  if (botScore >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required (user token, not session token)
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting
  const ip = getIP(request);
  const rateCheck = checkExpensiveEndpointRateLimit(ip, user.uid);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rateCheck.resetSeconds) } }
    );
  }

  // 4. Anomaly detection
  if (detectAnomalousPattern(`voice-feedback:${user.uid}`)) {
    const { suspended } = flagAccount(user.uid);
    return NextResponse.json(
      { error: suspended ? "Account temporarily suspended" : "Request rate too high" },
      { status: suspended ? 403 : 429 }
    );
  }

  try {
    const body = await request.json();
    const { sessionId, minutesUsed = 0 } = body as { sessionId: string; minutesUsed: number };

    if (!sessionId) {
      return NextResponse.json(
        { error: "Missing sessionId" },
        { status: 400 }
      );
    }

    // 5. Get session
    const session = getSession(sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session not found or already expired" },
        { status: 404 }
      );
    }

    // 6. Track usage
    if (minutesUsed > 0) {
      const amount = Math.max(0.1, Math.round(minutesUsed * 10) / 10); // minimum 0.1 min
      incrementUsage("voiceAgentMinutes", amount);
    }

    // 7. Build full transcript for analysis
    const fullTranscript = session.transcript
      .map((t) => `${t.role === "interviewer" ? "Interviewer" : "Candidate"}: ${t.content}`)
      .join("\n\n");

    const questionList = session.questions
      .map((q, i) => `Q${i + 1}: ${q.text} (${q.category}, ${q.difficulty})`)
      .join("\n");

    // 8. Generate comprehensive feedback
    let overallScore = 70;
    let detailedFeedback = "";
    let strengths: string[] = [];
    let improvements: string[] = [];
    const perQuestionBreakdown: Array<{
      question: string;
      score: number | null;
      feedback: string;
    }> = [];

    if (isDeepSeekConfigured() && fullTranscript.length > 50) {
      // Generate session-level summary
      const summaryPrompt = `Analyze this voice interview session and provide a comprehensive performance assessment.

SESSION INFO:
- Mode: ${session.mode}
- Company: ${session.context.config.company}
- Role: ${session.context.config.role} (${session.context.config.level})
- Type: ${session.context.config.interviewerType}
- Questions asked: ${session.questions.length}
- Candidate turns: ${session.transcript.filter((t) => t.role === "user").length}

QUESTIONS:
${questionList}

FULL TRANSCRIPT:
${fullTranscript.slice(-8000)}

Based on the above, provide:
1. OVERALL SCORE: X/100
2. RESPONSE QUALITY: (2-3 sentences)
3. STRENGTHS (3 bullet points)
4. AREAS TO IMPROVE (3 bullet points)
5. KEY TAKEAWAY (1 sentence)
6. RECOMMENDED PRACTICE TOPICS (3-5 topics)

Score rigorously. Banking interviews are competitive — 70+ is good, 80+ very strong, 90+ exceptional.`;

      try {
        const summary = await generateSummary(summaryPrompt);

        // Parse score from summary
        const scoreMatch = summary.match(/OVERALL SCORE:\s*(\d+)/i);
        if (scoreMatch) {
          overallScore = parseInt(scoreMatch[1], 10) || 70;
        }

        // Parse strengths
        const strengthsMatch = summary.match(/STRENGTHS?:?\s*\n((?:\s*•[^\n]+\n?)+)/i);
        if (strengthsMatch) {
          strengths = strengthsMatch[1]
            .split("\n")
            .filter((s) => s.trim().startsWith("•"))
            .map((s) => s.replace(/^[•\-\s]+/, "").trim())
            .filter(Boolean);
        }

        // Parse improvements
        const improvementsMatch = summary.match(/(?:AREAS TO IMPROVE|IMPROVEMENTS?):?\s*\n((?:\s*•[^\n]+\n?)+)/i);
        if (improvementsMatch) {
          improvements = improvementsMatch[1]
            .split("\n")
            .filter((s) => s.trim().startsWith("•"))
            .map((s) => s.replace(/^[•\-\s]+/, "").trim())
            .filter(Boolean);
        }

        detailedFeedback = summary;
      } catch (e) {
        console.error("Feedback generation error:", e);
        detailedFeedback = "Feedback generation encountered an error. Please try again.";
      }

      // Generate per-question feedback (for the last few questions with actual answers)
      const answeredQuestions = session.questions.filter((q) =>
        session.transcript.some(
          (t) => t.role === "user" && t.content.length > 20
        )
      );

      for (const q of answeredQuestions.slice(-5)) {
        try {
          const userAnswer = session.transcript
            .filter((t) => t.role === "user")
            .map((t) => t.content)
            .join(" ");
          const fb = await generateFeedback(
            userAnswer.slice(0, 2000),
            q.text,
            q.category,
            q.difficulty
          );
          perQuestionBreakdown.push({
            question: q.text,
            score: fb.overallScore,
            feedback: fb.detailedFeedback?.slice(0, 300) || "",
          });
        } catch {
          perQuestionBreakdown.push({
            question: q.text,
            score: null,
            feedback: "Feedback unavailable for this question.",
          });
        }
      }
    } else {
      detailedFeedback = "Not enough conversation data to generate meaningful feedback. Try answering more questions in your next session.";
    }

    // 9. Build recommended practice topics
    const categories = new Map<string, number>();
    for (const q of session.questions) {
      categories.set(q.category, (categories.get(q.category) || 0) + 1);
    }
    const recommendedPractice = [...categories.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat]) => cat);

    return NextResponse.json({
      success: true,
      overallScore,
      strengths: strengths.length > 0 ? strengths : ["Participated in the voice interview session"],
      improvements: improvements.length > 0 ? improvements : ["Practice more questions to build confidence"],
      detailedFeedback,
      perQuestionBreakdown,
      recommendedPractice,
      sessionStats: {
        questionsAsked: session.questions.length,
        userTurns: session.transcript.filter((t) => t.role === "user").length,
        durationMinutes: Math.round((Date.now() - session.startedAt) / 60000),
        mode: session.mode,
      },
      modelUsed: isDeepSeekConfigured() ? "deepseek" : "fallback",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Feedback generation failed";
    console.error("Voice agent feedback error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No new type errors

---

### Task 5: Modify Plans (voiceAgentMinutes Quota)

**Files:**
- Modify: `src/lib/plans.ts`

**Interfaces:**
- Consumes: Existing `PLANS`, `UsageRecord`, `PERIODS` in `plans.ts`
- Produces: Added `voiceAgentMinutes` to all three structures

- [ ] **Step 1: Add `voiceAgentMinutes` to PlanConfig limits**

In `src/lib/plans.ts`, find the `PlanConfig` interface `limits` object (around line 30) and add `voiceAgentMinutes: number;`:

```typescript
// Find this block around line 30:
limits: { mockInterviews: number; interviewHours: number; docUploads: number; voiceHours: number; voiceInterviewMinutes: number; };

// Change to:
limits: { mockInterviews: number; interviewHours: number; docUploads: number; voiceHours: number; voiceInterviewMinutes: number; voiceAgentMinutes: number; };
```

- [ ] **Step 2: Add values to PLANS constant**

In the same file, find the `PLANS` constant (around line 34) and add `voiceAgentMinutes` to each tier:

```typescript
// Free tier (line 36) — limits object:
limits: { mockInterviews: 3, interviewHours: 0, docUploads: 0, voiceHours: 0, voiceInterviewMinutes: 0, voiceAgentMinutes: 0 },

// Pro tier (line 39) — limits object:
limits: { mockInterviews: 50, interviewHours: 5, docUploads: 3, voiceHours: 2, voiceInterviewMinutes: 30, voiceAgentMinutes: 30 },

// Premium tier (line 42) — limits object:
limits: { mockInterviews: 999, interviewHours: 20, docUploads: 30, voiceHours: 10, voiceInterviewMinutes: 120, voiceAgentMinutes: 120 },
```

- [ ] **Step 3: Add to UsageRecord interface and PERIODS**

Find the `UsageRecord` interface (around line 47) and add `voiceAgentMinutes: number;`:

```typescript
export interface UsageRecord { mockInterviews: number; interviewHours: number; docUploads: number; voiceHours: number; voiceInterviewMinutes: number; voiceAgentMinutes: number; periodStart: string; }
```

Find `PERIODS` (around line 49) and add the entry:

```typescript
export const PERIODS: Record<string, UsagePeriod> = { mockInterviews:"weekly", interviewHours:"weekly", docUploads:"weekly", voiceHours:"weekly", voiceInterviewMinutes:"monthly", voiceAgentMinutes:"monthly" };
```

- [ ] **Step 4: Add to getCurrentUsage fresh record**

Find `getCurrentUsage()` (around line 51) and update the fresh record defaults:

```typescript
// In the fresh record (line 67):
const fresh = { mockInterviews:0, interviewHours:0, docUploads:0, voiceHours:0, voiceInterviewMinutes:0, voiceAgentMinutes:0, periodStart:new Date().toISOString().split("T")[0] };

// In the reset record (line 59):
const reset = { mockInterviews:0, interviewHours:0, docUploads:0, voiceHours:0, voiceInterviewMinutes:0, voiceAgentMinutes:0, periodStart:new Date().toISOString().split("T")[0] };
```

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No type errors

---

### Task 6: Modify Middleware (CSP + Rate Limiting)

**Files:**
- Modify: `src/middleware.ts`

**Interfaces:**
- Consumes: Existing middleware CSP and rate-limit configuration
- Produces: Added Deepgram Voice Agent domain to CSP `connect-src`, added voice-agent API path to rate limiting

- [ ] **Step 1: Add Deepgram Voice Agent domain to CSP**

In `src/middleware.ts`, find the `connect-src` CSP directive (around line 112) and append the Voice Agent WebSocket domain:

```typescript
// Find:
"connect-src 'self' https://*.firebaseio.com https://*.googleapis.com https://api.deepseek.com https://api.sendgrid.com https://api.deepgram.com https://www.google.com",

// Replace with:
"connect-src 'self' https://*.firebaseio.com https://*.googleapis.com https://api.deepseek.com https://api.sendgrid.com https://api.deepgram.com https://www.google.com wss://agent.deepgram.com https://agent.deepgram.com",
```

- [ ] **Step 2: Add voice-agent to expensive endpoint rate limiting**

Find the expensive endpoint rate-limit section (around line 160-170 in the middleware) and add the voice-agent paths:

Look for a section like:
```typescript
if (pathname.startsWith("/api/deepgram") || pathname.startsWith("/api/interviews/feedback") || pathname.startsWith("/api/faq/ask")) {
  // expensive endpoint rate limiting
}
```

Add the voice-agent paths:
```typescript
if (pathname.startsWith("/api/deepgram") || pathname.startsWith("/api/interviews/feedback") || pathname.startsWith("/api/faq/ask") || pathname.startsWith("/api/voice-agent")) {
  // expensive endpoint rate limiting
}
```

- [ ] **Step 3: Verify the file parses correctly**

Run: `npx tsc --noEmit`
Expected: No new type errors

---

### Task 7: VoiceAgentSession Client Component

**Files:**
- Create: `src/components/VoiceAgentSession.tsx`

**Interfaces:**
- Consumes: `useFirebaseAuth` from `@/lib/firebase-auth`
- Consumes: `checkQuota`, `getEffectivePlan`, `incrementUsage` from `@/lib/plans`
- Produces: `<VoiceAgentSession>` React component — manages Deepgram Voice Agent WebSocket, mic, audio, and session lifecycle

- [ ] **Step 1: Write the component**

Create `src/components/VoiceAgentSession.tsx`:

```typescript
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { checkQuota, getEffectivePlan, incrementUsage } from "@/lib/plans";
import { cn } from "@/lib/utils";

// ── Types ────────────────────────────────────────────────

type ConnectionState =
  | "preflight"
  | "connecting"
  | "active"
  | "thinking"
  | "ended";

interface VoiceAgentSessionProps {
  mode: "simulation" | "coaching";
  config: {
    company: string;
    role: string;
    level: string;
    interviewerType: string;
    questionSource: string;
    region: string;
    numQuestions: number;
  };
  questions: { id: string; text: string; category: string; difficulty: string }[];
  onEnd: (result: {
    sessionId: string;
    feedback: Record<string, unknown> | null;
    questions: { id: string; text: string; category: string; difficulty: string }[];
    transcript: string[];
    durationMinutes: number;
    mode: string;
  }) => void;
  onQuotaExceeded: () => void;
}

interface DeepgramMessage {
  type: string;
  transcript?: string;
  text?: string;
  is_final?: boolean;
  session_complete?: boolean;
}

// ── Component ────────────────────────────────────────────

export default function VoiceAgentSession(props: VoiceAgentSessionProps) {
  const { mode, config, questions, onEnd, onQuotaExceeded } = props;
  const { getIdToken } = useFirebaseAuth();

  const [connState, setConnState] = useState<ConnectionState>("preflight");
  const [currentQ, setCurrentQ] = useState(0);
  const [lastAgentText, setLastAgentText] = useState("");
  const [lastUserText, setLastUserText] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [minutesUsed, setMinutesUsed] = useState(0);
  const [error, setError] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionIdRef = useRef("");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transcriptRef = useRef<string[]>([]);

  // ── Timer ───────────────────────────────────────────────
  useEffect(() => {
    if (connState === "active" || connState === "thinking") {
      timerRef.current = setInterval(() => {
        setMinutesUsed((prev) => {
          const next = prev + 1 / 60;
          if (timeLeft > 0 && next >= timeLeft - 1) {
            // 1-minute warning
          }
          return next;
        });
      }, 60000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [connState, timeLeft]);

  // ── Start session ──────────────────────────────────────
  const startSession = useCallback(async () => {
    const tier = getEffectivePlan();
    const quota = checkQuota("voiceAgentMinutes", tier);
    if (!quota.allowed) {
      onQuotaExceeded();
      return;
    }

    setTimeLeft(quota.limit - quota.used);
    setConnState("connecting");
    setError("");

    try {
      // Load past sessions and favorites for personalization
      let pastSessions: { date: string; score: number; questions: string[] }[] = [];
      let favoriteIds: string[] = [];
      try {
        pastSessions = JSON.parse(localStorage.getItem("ib_mock_sessions") || "[]");
        favoriteIds = JSON.parse(localStorage.getItem("ib_favorite_questions") || "[]");
      } catch {}

      const token = await getIdToken().catch(() => null);
      const res = await fetch("/api/voice-agent/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          mode,
          config,
          pastSessions: pastSessions.slice(0, 10).map((s: { date: string; score: number; questions: { text: string }[] }) => ({
            date: s.date,
            score: s.score,
            questions: (s.questions || []).map((q: { text: string }) => q.text || q),
          })),
          favoriteIds,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        if (res.status === 402) {
          onQuotaExceeded();
          return;
        }
        setError(err.error || "Failed to start session");
        setConnState("preflight");
        return;
      }

      const data = await res.json();
      sessionIdRef.current = data.sessionId;

      // Connect to Deepgram Voice Agent WebSocket
      const ws = new WebSocket(data.deepgramConfig.url);
      wsRef.current = ws;

      ws.onopen = () => {
        // Send agent config
        ws.send(JSON.stringify({
          type: "start",
          api_key: data.deepgramConfig.apiKey,
          agent: data.deepgramConfig.agentConfig.agent,
          think: data.deepgramConfig.agentConfig.think,
          speak: data.deepgramConfig.agentConfig.speak,
          listen: data.deepgramConfig.agentConfig.listen,
        }));
        setConnState("active");
      };

      ws.onmessage = (event) => {
        try {
          const msg: DeepgramMessage = JSON.parse(event.data as string);
          handleDeepgramMessage(msg);
        } catch {}
      };

      ws.onclose = () => {
        if (connState !== "ended") {
          endSessionInternal();
        }
      };

      ws.onerror = () => {
        setError("Connection to voice agent failed. Please try again.");
        setConnState("preflight");
      };

      // Start mic capture
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true },
        });
        streamRef.current = stream;

        const audioCtx = new AudioContext({ sampleRate: 16000 });
        const source = audioCtx.createMediaStreamSource(stream);
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);

        processor.onaudioprocess = (e: AudioProcessingEvent) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const input = e.inputBuffer.getChannelData(0);
          const pcm = new Int16Array(input.length);
          for (let i = 0; i < input.length; i++) {
            const s = Math.max(-1, Math.min(1, input[i]));
            pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }
          ws.send(pcm.buffer);
        };

        source.connect(processor);
        processor.connect(audioCtx.destination);
      } catch {
        setError("Microphone access denied. Please allow microphone permissions.");
        setConnState("preflight");
      }
    } catch (e) {
      setError("Failed to initialize voice agent. Please try again.");
      setConnState("preflight");
    }
  }, [mode, config, onQuotaExceeded, getIdToken, connState]);

  // ── Handle messages from Deepgram ──────────────────────
  function handleDeepgramMessage(msg: DeepgramMessage) {
    switch (msg.type) {
      case "transcript":
        if (msg.is_final && msg.transcript) {
          setLastUserText(msg.transcript);
          transcriptRef.current.push(`You: ${msg.transcript}`);
          setConnState("thinking");
        }
        break;

      case "agent_response":
        if (msg.text) {
          setLastAgentText(msg.text);
          transcriptRef.current.push(`Interviewer: ${msg.text}`);
          setConnState("active");

          // Detect question advancement from response
          if (/\b(moving on|next question|let me ask|another question|let's switch)\b/i.test(msg.text)) {
            setCurrentQ((prev) => prev + 1);
          }

          if (msg.session_complete) {
            endSessionInternal();
          }
        }
        break;

      case "session_ended":
        endSessionInternal();
        break;

      case "error":
        console.error("Deepgram agent error:", msg);
        setError("Voice agent encountered an error. Please try again.");
        break;
    }
  }

  // ── End session ─────────────────────────────────────────
  const endSessionInternal = useCallback(async () => {
    setConnState("ended");

    // Stop mic
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    // Close WebSocket
    if (wsRef.current) {
      try {
        wsRef.current.send(JSON.stringify({ type: "stop" }));
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }

    // Track usage
    const mins = Math.max(0.1, Math.round(minutesUsed * 10) / 10);
    try {
      incrementUsage("voiceAgentMinutes", mins);
    } catch {}

    // Get feedback
    let feedback: Record<string, unknown> | null = null;
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch("/api/voice-agent/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          minutesUsed: mins,
        }),
      });
      if (res.ok) {
        feedback = await res.json();
      }
    } catch {}

    onEnd({
      sessionId: sessionIdRef.current,
      feedback,
      questions,
      transcript: transcriptRef.current,
      durationMinutes: Math.round(mins),
      mode,
    });
  }, [minutesUsed, questions, mode, onEnd, getIdToken]);

  // ── Cleanup on unmount ──────────────────────────────────
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (wsRef.current) {
        try {
          wsRef.current.send(JSON.stringify({ type: "stop" }));
          wsRef.current.close();
        } catch {}
      }
    };
  }, []);

  // ── Preflight / start screen ────────────────────────────
  if (connState === "preflight") {
    const tier = getEffectivePlan();
    const quota = checkQuota("voiceAgentMinutes", tier);

    return (
      <div className="max-w-2xl mx-auto text-center py-12 space-y-6">
        <div className="text-5xl">
          {mode === "simulation" ? "🎙️" : "🎓"}
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          {mode === "simulation" ? "Voice Interview Simulation" : "Voice Coaching Session"}
        </h2>
        <p className="text-muted-foreground">
          {config.company} · {config.role} · {config.numQuestions} questions
        </p>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          {mode === "simulation"
            ? "A realistic voice interview. The AI will conduct the interview like a real interviewer — no coaching or feedback until the end."
            : "Practice with a live AI coach who gives real-time feedback, hints, and guidance during the session."}
        </p>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 max-w-xs mx-auto">
          {tier === "free"
            ? "Voice interviews require a Pro or Premium subscription."
            : `${Math.round(quota.limit - quota.used)} of ${quota.limit} minutes remaining this month`}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {tier === "free" ? (
          <a
            href="/app/subscription"
            className="inline-block bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90"
          >
            Upgrade to Pro →
          </a>
        ) : (
          <button
            onClick={startSession}
            className="bg-gradient-brand text-white px-8 py-4 rounded-2xl text-lg font-bold hover:opacity-90 transition-opacity"
          >
            Start {mode === "simulation" ? "Interview" : "Coaching"} →
          </button>
        )}
      </div>
    );
  }

  // ── Active session UI ──────────────────────────────────
  const stateLabel = {
    connecting: "🔗 Connecting to voice agent...",
    active: "🎤 Listening — speak your answer",
    thinking: "⏳ Processing your response...",
    ended: "Session complete",
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-center py-8">
      {/* Status bar */}
      <div className="flex items-center justify-between text-sm">
        <span
          className={cn(
            "font-medium",
            connState === "active" && "text-green-600",
            connState === "thinking" && "text-blue-600 animate-pulse",
            connState === "connecting" && "text-amber-600 animate-pulse",
            connState === "ended" && "text-muted-foreground"
          )}
        >
          {stateLabel[connState]}
        </span>
        <span className="text-xs text-muted-foreground">
          Q{currentQ + 1}/{questions.length} · {Math.round(timeLeft - minutesUsed)} min left
        </span>
      </div>

      {/* Agent speech bubble */}
      {lastAgentText && (
        <div className="bg-white border border-border rounded-2xl p-6 text-left shadow-sm">
          <div className="text-[10px] text-primary uppercase tracking-wide mb-2 font-semibold">
            {mode === "simulation" ? "Interviewer" : "AI Coach"}
          </div>
          <p className="text-foreground leading-relaxed">{lastAgentText}</p>
        </div>
      )}

      {/* User transcript */}
      {lastUserText && (
        <div className="bg-gray-950 text-gray-300 rounded-xl p-4 text-sm text-left">
          <div className="text-[10px] text-gray-500 uppercase tracking-wide mb-2 font-semibold">
            You Said
          </div>
          <p className="whitespace-pre-wrap">{lastUserText}</p>
        </div>
      )}

      {/* Coaching hints placeholder — shows when agent gives a hint */}
      {mode === "coaching" && lastAgentText.toLowerCase().includes("hint") && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-left">
          <div className="text-[10px] text-amber-700 uppercase tracking-wide mb-1 font-semibold">
            💡 Hint
          </div>
          <p className="text-sm text-amber-900">{lastAgentText}</p>
        </div>
      )}

      {/* Connecting spinner */}
      {connState === "connecting" && (
        <div className="flex items-center justify-center gap-2 py-8">
          <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
          <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
          <div className="w-3 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      )}

      {/* End button */}
      {connState !== "ended" && (
        <button
          onClick={endSessionInternal}
          className="text-red-500 hover:underline text-sm mt-4"
        >
          End {mode === "simulation" ? "Interview" : "Session"}
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No new type errors in the component (ScriptProcessorNode deprecation warnings are OK)

---

### Task 8: Modify Mock Interview Page

**Files:**
- Modify: `src/app/app/mock-interview/page.tsx`

**Interfaces:**
- Consumes: Existing `Config`, `QuestionItem`, `Answer`, `Session` types on the page
- Consumes: `VoiceAgentSession` component from `@/components/VoiceAgentSession`
- Consumes: `checkQuota` from `@/lib/plans`
- Produces: Added mode selector to Step 1, replaced Step 4 with `VoiceAgentSession`

- [ ] **Step 1: Add mode state to the page**

In `src/app/app/mock-interview/page.tsx`, find the `Config` type (around line 14) and add `mode`:

Find:
```typescript
type Config = { company: string; role: string; level: string; language: string; interviewerType: string; numQuestions: number; questionSource: string; region: string; };
```

Replace with:
```typescript
type Config = { company: string; role: string; level: string; language: string; interviewerType: string; numQuestions: number; questionSource: string; region: string; mode: string; };
```

- [ ] **Step 2: Add mode to config state initializer**

Find the `config` state initialization (around line 86) and add `mode`:

```typescript
const [config, setConfig] = useState<Config>({
  company: "",
  role: "",
  level: savedPrefs?.targetLevel || "Analyst",
  language: savedPrefs?.language || "English",
  interviewerType: "Technical",
  numQuestions: 8,
  questionSource: "mixed",
  region: "All",
  mode: "simulation",
});
```

- [ ] **Step 3: Add mode to PRESETS**

Find the `PRESETS` array (around line 19) and add `mode: "simulation"` to each:

```typescript
// Add mode: "simulation" to each preset object
{ company:"Goldman Sachs", role:"IBD Summer Analyst", level:"Analyst", language:"English", interviewerType:"Technical", numQuestions:8, questionSource:"mixed", region:"All", mode:"simulation" },
// ... same for other presets
```

- [ ] **Step 4: Add mode selector to Step 1 configuration form**

Find the configuration form in Step 1 (around line 386), locate the dropdown inputs (around line 388-391). After the `region` field, add the mode selector:

Inside the `.grid.grid-cols-2.gap-4` div in Step 1 (around line 385), add after the existing inputs:

```tsx
<div>
  <label className="text-xs text-muted-foreground block mb-1">Interview Mode</label>
  <div className="flex gap-2">
    <button
      type="button"
      onClick={() => setConfig({ ...config, mode: "simulation" })}
      className={cn(
        "flex-1 py-2.5 px-3 rounded-lg text-sm font-medium border transition-all",
        config.mode === "simulation"
          ? "border-primary bg-primary/5 text-primary ring-1 ring-primary"
          : "border-border hover:border-primary/30 text-muted-foreground"
      )}
    >
      🎙️ Simulation
    </button>
    <button
      type="button"
      onClick={() => setConfig({ ...config, mode: "coaching" })}
      className={cn(
        "flex-1 py-2.5 px-3 rounded-lg text-sm font-medium border transition-all",
        config.mode === "coaching"
          ? "border-primary bg-primary/5 text-primary ring-1 ring-primary"
          : "border-border hover:border-primary/30 text-muted-foreground"
      )}
    >
      🎓 Coaching
    </button>
  </div>
  <p className="text-[10px] text-muted-foreground mt-1">
    {config.mode === "simulation"
      ? "Realistic interview — no feedback until the end"
      : "Live coaching with real-time hints and corrections"}
  </p>
</div>
```

- [ ] **Step 5: Replace Step 4 VoiceInterview with VoiceAgentSession**

Find Step 4 (around line 343-356):

```typescript
if (step === 4) return (
  <VoiceInterview
    company={config.company} role={config.role} level={config.level}
    questionCount={config.numQuestions} questionSource={config.questionSource}
    region={config.region} interviewerType={config.interviewerType}
    questions={questions}
    onEnd={(voiceAnswers) => {
      // ...
    }}
    onQuotaExceeded={() => alert("Voice interview minutes exhausted...")}
  />
);
```

Replace the entire `step === 4` block with:

```typescript
if (step === 4) return (
  <VoiceAgentSession
    mode={config.mode as "simulation" | "coaching"}
    config={{
      company: config.company,
      role: config.role,
      level: config.level,
      interviewerType: config.interviewerType,
      questionSource: config.questionSource,
      region: config.region,
      numQuestions: config.numQuestions,
    }}
    questions={questions}
    onEnd={(result) => {
      const scored = questions.map((q) => {
        const qFeedback = (result.feedback as Record<string, unknown> | null)
          ?.perQuestionBreakdown as Array<{ question: string; score: number | null; feedback: string }> | undefined;
        const match = qFeedback?.find((f) => f.question === q.text);
        return {
          questionId: q.id,
          transcript: result.transcript?.join("\n") || "",
          score: match?.score ?? result.feedback?.overallScore ?? 70,
          feedback: match?.feedback || "",
          correctAnswer: "",
        };
      });

      const session: Session = {
        id: result.sessionId || Date.now().toString(36),
        config,
        questions,
        answers: scored,
        overallScore: (result.feedback as Record<string, unknown> | null)?.overallScore as number || null,
        status: "Complete",
        date: new Date().toISOString().split("T")[0],
      };

      saveHistory([session, ...history]);
      setShowCompletion(true);
      setOverallScore(session.overallScore);
      setAnswers(scored);
    }}
    onQuotaExceeded={() =>
      alert("Voice agent minutes exhausted. Upgrade to Premium for 120 min/month.")
    }
  />
);
```

Also add the import for VoiceAgentSession at the top of the file:

```typescript
import VoiceAgentSession from "@/components/VoiceAgentSession";
```

And add `overallScore` and `showCompletion` and `answers` to the props passed if they weren't already in scope — they already are (lines 102-103).

- [ ] **Step 6: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No new type errors

---

### Task 9: Integration Verification

**Files:**
- Verify all new and modified files compile together

- [ ] **Step 1: Run full TypeScript check**

Run: `npx tsc --noEmit`
Expected: All files compile cleanly

- [ ] **Step 2: Run lint check**

Run: `npx eslint src/lib/voice-agent.ts src/app/api/voice-agent/start/route.ts src/app/api/voice-agent/respond/route.ts src/app/api/voice-agent/feedback/route.ts src/components/VoiceAgentSession.tsx src/lib/plans.ts src/middleware.ts`
Expected: No lint errors (warnings are acceptable)

- [ ] **Step 3: Build check**

Run: `npm run build`
Expected: Build succeeds (may take 1-2 minutes)

- [ ] **Step 4: Manual smoke test plan**

1. Set dev plan override to "pro" in localStorage: `localStorage.setItem("ib_dev_plan_override", "pro")`
2. Navigate to `/app/mock-interview`
3. Configure an interview, select "Coaching" mode
4. Click "Voice" at Step 2
5. Verify VoiceAgentSession component renders with start button
6. Check quota display shows "30 of 30 minutes remaining"
7. Click "Start Coaching" — if Deepgram Voice Agent API key is configured, should connect; otherwise shows error

---

### Task 10: Commit

- [ ] **Step 1: Add all files**

```bash
git add src/lib/voice-agent.ts
git add src/app/api/voice-agent/start/route.ts
git add src/app/api/voice-agent/respond/route.ts
git add src/app/api/voice-agent/feedback/route.ts
git add src/components/VoiceAgentSession.tsx
git add src/lib/plans.ts
git add src/middleware.ts
git add src/app/app/mock-interview/page.tsx
git add docs/superpowers/specs/2026-07-13-voice-interview-agent-design.md
git add docs/superpowers/plans/2026-07-13-voice-interview-agent.md
```

- [ ] **Step 2: Commit**

```bash
git commit -m "feat: live voice interview agent with Deepgram Voice Agent API

- Add voice-agent core library (session store, prompt builder, RAG integration)
- Add /api/voice-agent/start, /respond, /feedback endpoints (DeepSeek-powered)
- Add VoiceAgentSession client component (WebSocket, mic, audio lifecycle)
- Add Interview Simulation and Coaching/Practice modes
- Add voiceAgentMinutes quota to plans (Pro: 30min, Premium: 120min)
- Add Deepgram Voice Agent CSP entries and rate limiting to middleware
- Integrate with existing mock-interview page (mode selector, Step 4 replacement)
- Personalization: profile data, session history, weak area targeting, favorites
- RAG grounding via existing searchKnowledgeBase() on every turn
- Existing text-based Mock Interview preserved as fallback (Step 3)"
```

// ============================================================
// Question detection (Step 6) — "is this interviewer utterance a
// question the candidate should be answered/hinted on?"
// ------------------------------------------------------------
// Runs on every FINAL Interviewer-stream transcript before a hint is
// generated. It must be instant and $0 (it fires on every utterance, most of
// which are NOT questions), so it's a deterministic rule set — no per-utterance
// LLM call. Precision matters: a false positive wastes an answer-generation
// call and clutters the hint feed; a false negative leaves the candidate with
// no hint. Extracted from AssistantLiveCoach so it is unit-testable.
// ============================================================

// Interrogative-ish openers that signal a genuine content question/prompt.
const QUESTION_STARTERS = [
  "what", "how", "why", "when", "where", "who", "which",
  "tell me", "walk me", "describe", "explain", "give me",
  "share", "can you", "could you", "would you", "do you",
  "have you", "are you", "discuss", "outline", "compare",
  "contrast", "evaluate", "assess", "define", "summarize",
  "let's", "please", "name a", "provide", "suppose", "imagine",
  "consider", "talk me through", "take me through",
];

const INTERROGATIVE_LEAD =
  /\b(what|how|why|when|where|who|which|tell|describe|explain|walk|discuss|compare|evaluate|assess|define|summarize|outline|share|suppose|imagine|consider)\b/i;

// Non-content chatter that the positive rules would otherwise misfire on
// (many even end with "?"). These are logistics / audio checks / pleasantries /
// meta — never something to generate a model answer for. Checked FIRST so they
// override the "?" and starter rules.
const NON_QUESTION_PATTERNS: RegExp[] = [
  // audio / tech checks
  /\b(can|could|are|will)\s+you\s+(hear|see)\s+me\b/i,
  /\bcan\s+you\s+hear\b/i,
  /\bis\s+my\s+(audio|mic|microphone|video|screen|camera|sound)\b/i,
  /\byou(?:'re| are)?\s+(?:on\s+)?mute(?:d)?\b/i,
  /\bcan\s+you\s+(hold|repeat|say that again|speak up|hear me now)\b/i,
  // logistics
  /\blet'?s\s+(take|get|begin|start|dive|jump|move|wrap|end|do|go)\b/i,
  /\b(give me|just give me)\s+(a|one)\s+(second|sec|moment|minute)\b/i,
  /\b(hold on|one second|one sec|one moment|bear with)\b/i,
  // greetings / closings / pleasantries
  /\b(thanks?|thank you)\s+(for|so much)\b/i,
  /\bnice to (meet|see) you\b/i,
  /\bgood to (meet|see) you\b/i,
  /\bhow (are|is|are you|was your|has your|'?s your)\b.*\b(you|day|week|weekend|morning|going)\b/i,
  /\bhow'?s it going\b/i,
  // meta — checking understanding / inviting the candidate's own questions
  /\bdoes that (make sense|sound (good|right)|work)\b/i,
  /\b(any|do you have any|got any)\s+questions?\s+(for me|for us)\b/i,
];

export interface UtteranceVerdict {
  isQuestion: boolean;
  reason: string; // for logging / manual review (Step 6)
}

export function classifyUtterance(text: string): UtteranceVerdict {
  const t = (text || "").trim().toLowerCase();
  if (!t || t.length < 8) return { isQuestion: false, reason: "too-short" };

  for (const pat of NON_QUESTION_PATTERNS) {
    if (pat.test(t)) return { isQuestion: false, reason: "excluded-chatter" };
  }

  if (t.endsWith("?")) return { isQuestion: true, reason: "ends-with-?" };
  if (QUESTION_STARTERS.some((s) => t.startsWith(s)))
    return { isQuestion: true, reason: "question-starter" };

  const firstWords = t.split(/\s+/).slice(0, 5).join(" ");
  if (INTERROGATIVE_LEAD.test(firstWords) && t.length > 15)
    return { isQuestion: true, reason: "interrogative-lead" };

  return { isQuestion: false, reason: "no-signal" };
}

// Backwards-compatible boolean form (drop-in for the old detectQuestion).
export function detectQuestion(text: string): boolean {
  return classifyUtterance(text).isQuestion;
}

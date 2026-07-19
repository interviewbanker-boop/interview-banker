// ============================================================
// Knowledge Base — searches existing question banks for answers
// before falling back to AI. Zero cost, instant, curated.
// ============================================================

import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUESTION_BANK_1000 } from "@/lib/questionBank1000";

interface SearchResult {
  question: string;
  answer: string;
  score: number;
  source: string;
}

// ── Question Reformulation ──────────────────────────────

const QUESTION_STARTERS = [
  "what", "how", "why", "when", "where", "who", "which",
  "tell me", "walk me", "describe", "explain", "give me",
  "can you", "could you", "would you", "will you",
  "discuss", "outline", "compare", "contrast", "evaluate",
  "assess", "define", "summarize", "name", "provide", "share",
];

const FILLER_REGEX = /^(?:and then[,.\s]*|so then[,.\s]*|okay so[,.\s]*|okay[,.\s]+and[,.\s]*|right so[,.\s]*|so now[,.\s]*|and let'?s[,.\s]*|let'?s just[,.\s]*|let'?s see[,.\s]*|i mean[,.\s]*|you know[,.\s]*|like i said[,.\s]*|as i mentioned[,.\s]*|um[,\s]*|uh[,\s]*|hmm[,\s]*|well[,.\s]*|so[,.\s]+|and[,.\s]+|okay[,.\s]*|right[,.\s]+|now[,.\s]+|then[,.\s]+)/i;

// Clauses that introduce the real question
const WHICH_IS_REGEX = /[,.\s]*(?:which|that)\s+(?:is|are|was|were|would be)\s*/i;

const FILLER_SUFFIXES = [
  "right?", "okay?", "you know?", "isn't it?", "correct?", "yeah?",
  "does that make sense?", "am i right?",
];

export function reformulateQuestion(raw: string): string {
  let q = raw.trim();

  // Remove speaker prefix
  q = q.replace(/^Speaker\s*\d+\s*:\s*/i, "");

  // Strip leading filler phrases (loop until no more matches)
  let prev = "";
  while (prev !== q) {
    prev = q;
    q = q.replace(FILLER_REGEX, "");
  }

  // Extract the real question from "which is X" clauses
  // "let's start with X, which is Y?" → "Y?"
  const whichMatch = q.match(new RegExp(`^(.+?)${WHICH_IS_REGEX.source}(.+)$`, "i"));
  if (whichMatch) {
    const intro = whichMatch[1].trim();
    const realQ = whichMatch[2].trim();
    // Only replace if intro contains "start with" / "first one" and realQ looks like a question
    if (/\b(start|begin|first|one)\b/i.test(intro) && QUESTION_STARTERS.some(s => realQ.toLowerCase().startsWith(s))) {
      q = realQ;
    }
  }

  // Strip trailing filler questions
  for (const filler of FILLER_SUFFIXES) {
    if (q.toLowerCase().endsWith(" " + filler.toLowerCase())) {
      q = q.slice(0, -(filler.length + 1));
    }
  }

  // Remove surrounding quotes
  q = q.replace(/^["']|["']$/g, "");

  // Clean whitespace and stray punctuation
  q = q.replace(/\s+/g, " ").replace(/^[,.\s]+|[,.\s]+$/g, "").trim();

  // Capitalize first letter
  if (q.length > 0) q = q[0].toUpperCase() + q.slice(1);

  // Add ? if it looks like a question
  if (QUESTION_STARTERS.some(s => q.toLowerCase().startsWith(s)) && !q.endsWith("?")) {
    q = q + "?";
  }

  return q || raw.trim();
}

// ── Scoring ──────────────────────────────────────────────

// Common finance stop words to filter when comparing
const STOP_WORDS = new Set([
  "the","a","an","is","are","was","were","do","does","did","can","could",
  "would","will","shall","may","might","must","should","and","or","not",
  "in","on","at","to","for","of","with","by","from","up","about","into",
  "through","during","before","after","what","how","why","when","where",
  "who","which","this","that","these","those","it","its","you","your",
]);

// Key finance terms that carry meaning
const FINANCE_TERMS = new Set([
  "enterprise value","equity value","wacc","capm","beta","dcf","lbo",
  "irr","npv","ebitda","ebit","free cash flow","fcf","cost of equity",
  "cost of debt","discount rate","terminal value","perpetuity","exit multiple",
  "comparable","precedent","merger","m&a","acquisition","accretion","dilution",
  "synergy","goodwill","depreciation","amortization","three statement",
  "3 statement","balance sheet","income statement","cash flow","revenue",
  "operating income","net income","gross margin","operating margin",
  "interest","dividend","tax shield","capital structure","debt","equity",
  "preferred stock","market cap","treasury","libor","sofr","spread","yield",
  "risk free","risk premium","private company","public company",
  "levered beta","unlevered beta","walk me through","pitch","investment",
  "banking","resume","strength","weakness","failure","leadership",
  "teamwork","valuation","modeling","leveraged buyout","inflation",
]);

function tokenize(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOP_WORDS.has(w));
}

function extractBigrams(text: string): string[] {
  const tokens = tokenize(text);
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    bigrams.push(tokens[i] + " " + tokens[i + 1]);
  }
  return bigrams;
}

function scoreMatch(query: string, candidate: string): number {
  const qTokens = new Set(tokenize(query));
  const qBigrams = new Set(extractBigrams(query));
  const cTokens = new Set(tokenize(candidate));
  const cBigrams = new Set(extractBigrams(candidate));

  // Count matching unigrams
  let unigramMatches = 0;
  for (const t of qTokens) {
    if (cTokens.has(t)) unigramMatches++;
  }
  // Count matching bigrams (phrase matching)
  let bigramMatches = 0;
  for (const b of qBigrams) {
    if (cBigrams.has(b)) bigramMatches++;
  }
  // Count matching finance terms (weighted higher)
  let termMatches = 0;
  for (const t of qTokens) {
    if (FINANCE_TERMS.has(t) && cTokens.has(t)) termMatches++;
  }
  // Also check the original query for multi-word finance terms
  const qLower = query.toLowerCase();
  for (const term of FINANCE_TERMS) {
    if (term.includes(" ") && qLower.includes(term) && candidate.toLowerCase().includes(term)) {
      termMatches += 2;
    }
  }

  const totalQTokens = qTokens.size || 1;
  const unigramScore = unigramMatches / totalQTokens;
  const bigramScore = qBigrams.size > 0 ? bigramMatches / qBigrams.size : 0;
  const termScore = termMatches / Math.max(totalQTokens, 1);

  // Weighted combination: terms = 0.5, unigrams = 0.3, bigrams = 0.2
  return Math.min(1, termScore * 0.5 + unigramScore * 0.3 + bigramScore * 0.2);
}

export function searchKnowledgeBase(rawQuestion: string): SearchResult | null {
  // Reformulate for cleaner matching
  const question = reformulateQuestion(rawQuestion);
  const results: SearchResult[] = [];

  // Search FINANCE_QUESTIONS
  for (const q of FINANCE_QUESTIONS) {
    const score = scoreMatch(question, q.text);
    if (score > 0.30) {
      results.push({
        question: q.text,
        answer: q.sampleAnswer,
        score,
        source: "finance-questions",
      });
    }
  }

  // Search QUESTION_BANK_1000 (first 500 entries for performance)
  for (const q of QUESTION_BANK_1000.slice(0, 500)) {
    const score = scoreMatch(question, q.text);
    if (score > 0.35) {
      results.push({
        question: q.text,
        answer: q.explanation,
        score,
        source: "question-bank",
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  const best = results[0];

  // Strict threshold: only use KB if ≥ 0.60 confidence
  if (best && best.score >= 0.60) {
    return best;
  }

  return null;
}


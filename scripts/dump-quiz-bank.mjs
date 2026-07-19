// ============================================================
// Build the CURATED live-matcher corpus → agent-worker/data/quiz-bank.json
// ------------------------------------------------------------
// Python can't import the TypeScript question banks, so this Node script
// (Node 24 strips TS types natively) merges the real Q&A-shaped sources into
// one clean JSON that the Python ingest (agent-worker/ingest/quiz_bank.py)
// embeds into Chroma (Collection A). Re-run when any source bank changes.
//
// CORPUS POLICY (curated merge — decided 2026-07):
//   The repo's "700+" is quizBank.ts's QUIZ_BANK, a multiple-choice quiz set
//   whose answers are ~40% auto-generated boilerplate plus many synthetic
//   near-duplicate variants. Ingesting it wholesale DILUTES the live matcher.
//   Instead we curate:
//     1. All open-ended finance Q&A (financeQuestions) — rich free-text answers.
//     2. Real MCQ entries (questionBank1000 hand-written + domain sets, quizData)
//        converted to Q&A form: answer = correct option (+ explanation if real).
//   We DROP:
//     - Synthetic filler questions ("How would you approach X in the context of Y?").
//     - Templated/boilerplate explanations (kept only as the correct-option answer).
//     - Duplicate questions (normalized-text dedup; higher-quality source wins).
//
// Run:  node scripts/dump-quiz-bank.mjs
// ============================================================

import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");
const OUT_PATH = resolve(projectRoot, "agent-worker/data/quiz-bank.json");

const imp = (rel) => import(pathToFileURL(resolve(projectRoot, rel)).href);
const { FINANCE_QUESTIONS } = await imp("src/lib/financeQuestions.ts");
const { QUESTION_BANK_1000 } = await imp("src/lib/questionBank1000.ts");
const { QUIZZES } = await imp("src/lib/quizData.ts");

// ── Quality filters ────────────────────────────────────────
// Pure synthetic filler produced by questionBank1000's "mass-generate to 1000+"
// loop — generic phrasing, no real answer. Exclude the QUESTION entirely.
const isSyntheticQuestion = (t) =>
  /^how would you approach .+ in the context of /i.test(t || "");

// Boilerplate explanation fragments (templated in the source). We never use
// these as the answer body — the correct option carries the real information.
const TEMPLATED_EXPLANATION = [
  "is a key concept in",
  "is fundamental to",
  "understanding this is essential",
  "understanding payment infrastructure",
  "is a key technical concept tested in",
  "refers to a specific methodology within",
  "understanding it is critical",
  "is essential for success in",
  "directly impacts deal evaluation",
  "professionals use to evaluate opportunities and risks",
];
const isTemplatedExplanation = (e) => {
  const s = (e || "").toLowerCase();
  return !s || TEMPLATED_EXPLANATION.some((frag) => s.includes(frag));
};

// Convert one MCQ into a standalone Q&A answer: lead with the correct option,
// append the explanation only when it's genuine and adds detail.
function mcqAnswer({ options, correctIndex, explanation }) {
  const correct = (options?.[correctIndex] ?? "").trim();
  const expl = (explanation ?? "").trim();
  const parts = [];
  if (correct) parts.push(correct);
  if (expl && !isTemplatedExplanation(expl) && expl !== correct) parts.push(expl);
  return parts.join(" — ");
}

// ── Dedup key ──────────────────────────────────────────────
const normKey = (t) => (t || "").toLowerCase().replace(/[^a-z0-9]/g, "");

// ── Merge (priority order = quality order; first-seen wins) ─
const seen = new Set();
const items = [];
const stats = { openEnded: 0, questionBank1000: 0, quizData: 0, dropped: 0, dupes: 0 };

function add({ id, text, answer, category, difficulty, source }) {
  const t = (text || "").trim();
  const a = (answer || "").trim();
  if (!t || !a) {
    stats.dropped++;
    return;
  }
  if (isSyntheticQuestion(t)) {
    stats.dropped++;
    return;
  }
  const key = normKey(t);
  if (seen.has(key)) {
    stats.dupes++;
    return;
  }
  seen.add(key);
  items.push({ id, text: t, answer: a, category: category || "", difficulty: difficulty || "", source });
}

// 1) Open-ended finance interview Q&A — highest quality, real model answers.
for (const q of FINANCE_QUESTIONS) {
  const before = items.length;
  add({
    id: q.id,
    text: q.text,
    answer: q.sampleAnswer,
    category: q.category,
    difficulty: q.difficulty,
    source: "finance-open-ended",
  });
  if (items.length > before) stats.openEnded++;
}

// 2) quizData — 6 curated finance quizzes, hand-written explanations.
for (const quiz of QUIZZES) {
  for (const q of quiz.questions) {
    const before = items.length;
    add({
      id: `qd-${q.id}`,
      text: q.text,
      answer: mcqAnswer(q),
      category: quiz.category || "",
      difficulty: quiz.difficulty || "",
      source: "quiz-data",
    });
    if (items.length > before) stats.quizData++;
  }
}

// 3) questionBank1000 — hand-written + domain MCQs (Private Credit, Fintech,
//    Blockchain, Project Finance add NEW topic coverage). Synthetic filler and
//    templated explanations are handled by the filters above.
for (const q of QUESTION_BANK_1000) {
  const before = items.length;
  add({
    id: `qb-${q.id}`,
    text: q.text,
    answer: mcqAnswer(q),
    category: q.category,
    difficulty: q.difficulty,
    source: "question-bank-1000",
  });
  if (items.length > before) stats.questionBank1000++;
}

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(
  OUT_PATH,
  JSON.stringify({ count: items.length, generatedBy: "dump-quiz-bank.mjs", items }, null, 2)
);

const byCategory = {};
for (const it of items) byCategory[it.category] = (byCategory[it.category] || 0) + 1;

console.log(`[dump-quiz-bank] wrote ${items.length} curated Q&A pairs → ${OUT_PATH}`);
console.log(`[dump-quiz-bank] kept by source:`, {
  "finance-open-ended": stats.openEnded,
  "quiz-data": stats.quizData,
  "question-bank-1000": stats.questionBank1000,
});
console.log(`[dump-quiz-bank] dropped ${stats.dropped} (empty/synthetic), ${stats.dupes} duplicates`);
console.log(`[dump-quiz-bank] by category:`, byCategory);

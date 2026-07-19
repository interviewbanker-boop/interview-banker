// ============================================================
// InterviewBanker — AI Interview Assistant Session Database
// Firestore-backed CRUD for assistant sessions, transcript
// lines, QA pairs, and summaries. All functions take uid as
// the first parameter to avoid expensive collection-group queries.
// ============================================================
/* eslint-disable @typescript-eslint/no-explicit-any -- firebase-admin dynamic import surfaces are intentionally untyped */

import { ensureAdmin, getAdminDb } from "@/lib/firebase-admin";

// ── Types ────────────────────────────────────────────────

export type StreamUsed = "tab" | "mic" | "both";
export type SummaryStatus = "pending" | "completed" | "failed" | "insufficient";
export type TranscriptSpeaker = "Interviewer" | "Candidate";

export interface AssistantSessionConfig {
  company: string;
  stage: string;
  streamsUsed: StreamUsed;
  interviewProcessId?: string | null;
}

export interface AssistantSession {
  sessionId: string;
  uid: string;
  interviewProcessId: string | null;
  startedAt: number;
  endedAt: number | null;
  streamsUsed: StreamUsed;
  summaryStatus: SummaryStatus;
  company: string;
  stage: string;
  createdAt: number;
}

export interface TranscriptLine {
  speaker: TranscriptSpeaker;
  text: string;
  startMs: number;
  endMs: number;
  sequenceIndex: number;
}

export interface QaPair {
  questionText: string;
  modelAnswerText: string;
  candidateAnswerText: string | null;
  score: number | null;
  scoreRationale: string | null;
  detectedAt: number;
}

export interface SessionSummary {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  generatedAt: number;
  retryCount: number;
}

// ── Session ID generation ────────────────────────────────

function generateSessionId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "as_";
  for (let i = 0; i < 16; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

// ── Internal: get session collection ref ─────────────────

function sessionsCol(db: any, uid: string) {
  return db.collection("users").doc(uid).collection("assistantSessions");
}

// ── Create Session ───────────────────────────────────────

/**
 * Persist a new assistant session to Firestore.
 * Creates `users/{uid}/assistantSessions/{sessionId}` document.
 *
 * @param uid    - Firebase Auth user ID
 * @param config - Assistant session configuration
 * @returns      - The generated sessionId
 */
export async function createAssistantSession(
  uid: string,
  config: AssistantSessionConfig
): Promise<string> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot create assistant session");

  const sessionId = generateSessionId();
  const now = Date.now();

  const sessionDoc: AssistantSession = {
    sessionId,
    uid,
    interviewProcessId: config.interviewProcessId ?? null,
    startedAt: now,
    endedAt: null,
    streamsUsed: config.streamsUsed,
    summaryStatus: "pending",
    company: config.company,
    stage: config.stage,
    createdAt: now,
  };

  await sessionsCol(db, uid).doc(sessionId).set(sessionDoc);

  console.log(`[AssistantDB] Session ${sessionId} created for user ${uid} (company: ${config.company}, stage: ${config.stage})`);
  return sessionId;
}

// ── Append Transcript Lines ──────────────────────────────

/**
 * Append transcript lines to an existing session using a batch write.
 * Writes to `users/{uid}/assistantSessions/{sessionId}/transcriptLines/{lineId}`.
 *
 * @param uid       - Firebase Auth user ID
 * @param sessionId - The assistant session ID
 * @param lines     - Array of TranscriptLine objects to persist
 */
export async function appendTranscriptLines(
  uid: string,
  sessionId: string,
  lines: TranscriptLine[]
): Promise<void> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot append transcript lines");

  if (lines.length === 0) return;

  const batch = db.batch();
  const linesCol = sessionsCol(db, uid).doc(sessionId).collection("transcriptLines");

  for (const line of lines) {
    const lineId = `line_${line.sequenceIndex}_${Math.random().toString(36).slice(2, 8)}`;
    batch.set(linesCol.doc(lineId), line);
  }

  await batch.commit();
  console.log(`[AssistantDB] ${lines.length} transcript line(s) appended to session ${sessionId}`);
}

// ── Add QA Pair ──────────────────────────────────────────

/**
 * Add a question-answer pair to an existing session.
 * Writes to `users/{uid}/assistantSessions/{sessionId}/qaPairs/{qaId}`.
 *
 * @param uid     - Firebase Auth user ID
 * @param sessionId - The assistant session ID
 * @param qaPair  - The QA pair data to persist
 * @returns       - The generated qaId
 */
export async function addQaPair(
  uid: string,
  sessionId: string,
  qaPair: QaPair
): Promise<string> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot add QA pair");

  const qaId = `qa_${qaPair.detectedAt}_${Math.random().toString(36).slice(2, 8)}`;

  await sessionsCol(db, uid)
    .doc(sessionId)
    .collection("qaPairs")
    .doc(qaId)
    .set(qaPair);

  console.log(`[AssistantDB] QA pair ${qaId} added to session ${sessionId}`);
  return qaId;
}

// ── Update QA Pair ───────────────────────────────────────

/**
 * Update specific fields of an existing QA pair.
 * Only candidateAnswerText, score, and scoreRationale may be updated.
 *
 * @param uid       - Firebase Auth user ID
 * @param sessionId - The assistant session ID
 * @param qaId      - The QA pair document ID
 * @param updates   - Partial fields to update
 */
export async function updateQaPair(
  uid: string,
  sessionId: string,
  qaId: string,
  updates: Partial<Pick<QaPair, "candidateAnswerText" | "score" | "scoreRationale">>
): Promise<void> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot update QA pair");

  await sessionsCol(db, uid)
    .doc(sessionId)
    .collection("qaPairs")
    .doc(qaId)
    .update(updates);

  console.log(`[AssistantDB] QA pair ${qaId} updated in session ${sessionId}`);
}

// ── Replace all QA pairs (idempotent rewrite) ────────────

/**
 * Replace the entire qaPairs subcollection for a session in one batch:
 * deletes existing docs, then writes the provided pairs. Used by the summary
 * route to persist per-question model answers + scores idempotently (so a
 * re-run / historical re-score doesn't duplicate), for BOTH sessions that
 * already had qaPairs and sessions whose pairs were derived from the transcript.
 */
export async function replaceQaPairs(
  uid: string,
  sessionId: string,
  pairs: QaPair[]
): Promise<void> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot replace QA pairs");

  const qaCol = sessionsCol(db, uid).doc(sessionId).collection("qaPairs");
  const batch = db.batch();

  const existing = await qaCol.get();
  existing.forEach((doc: any) => batch.delete(doc.ref));

  pairs.forEach((qa, i) => {
    // Deterministic, ordered id so getAssistantSession's orderBy(detectedAt) is stable.
    const qaId = `qa_${String(i).padStart(3, "0")}_${qa.detectedAt}`;
    batch.set(qaCol.doc(qaId), qa);
  });

  await batch.commit();
  console.log(`[AssistantDB] Replaced qaPairs for session ${sessionId} with ${pairs.length} scored pair(s)`);
}

// ── Update Session Status ────────────────────────────────

/**
 * Update status fields on an existing assistant session.
 * Only endedAt, summaryStatus, and streamsUsed may be updated.
 *
 * @param uid       - Firebase Auth user ID
 * @param sessionId - The assistant session ID
 * @param updates   - Partial fields to update
 */
export async function updateSessionStatus(
  uid: string,
  sessionId: string,
  updates: Partial<Pick<AssistantSession, "endedAt" | "summaryStatus" | "streamsUsed">>
): Promise<void> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot update session status");

  await sessionsCol(db, uid).doc(sessionId).update(updates);

  console.log(`[AssistantDB] Session ${sessionId} status updated: ${JSON.stringify(updates)}`);
}

// ── Save Summary ─────────────────────────────────────────

/**
 * Save or overwrite the summary for an assistant session.
 * Always writes to the fixed doc ID "current" in the summary subcollection.
 *
 * @param uid          - Firebase Auth user ID
 * @param sessionId    - The assistant session ID
 * @param summaryData  - Summary data (without retryCount)
 * @param retryCount   - Optional retry count, defaults to 0
 */
export async function saveSummary(
  uid: string,
  sessionId: string,
  summaryData: Omit<SessionSummary, "retryCount">,
  retryCount: number = 0
): Promise<void> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot save summary");

  const summaryDoc: SessionSummary = {
    ...summaryData,
    retryCount,
  };

  await sessionsCol(db, uid)
    .doc(sessionId)
    .collection("summary")
    .doc("current")
    .set(summaryDoc);

  console.log(`[AssistantDB] Summary saved for session ${sessionId} (retryCount: ${retryCount})`);
}

// ── Get Session ──────────────────────────────────────────

/**
 * Fetch a complete assistant session including transcript lines,
 * QA pairs, and summary. Returns null if the session doc doesn't exist.
 *
 * @param uid       - Firebase Auth user ID
 * @param sessionId - The assistant session ID
 * @returns         - Full session data or null
 */
export async function getAssistantSession(
  uid: string,
  sessionId: string
): Promise<{
  session: AssistantSession;
  transcriptLines: TranscriptLine[];
  qaPairs: QaPair[];
  summary: SessionSummary | null;
} | null> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) return null;

  const sessionRef = sessionsCol(db, uid).doc(sessionId);
  const sessionSnap = await sessionRef.get();

  if (!sessionSnap.exists) return null;

  const session = sessionSnap.data() as AssistantSession;

  // Fetch transcript lines ordered by sequenceIndex ASC
  const linesSnapshot = await sessionRef
    .collection("transcriptLines")
    .orderBy("sequenceIndex", "asc")
    .get();

  const transcriptLines: TranscriptLine[] = [];
  linesSnapshot.forEach((doc: any) => {
    const data = doc.data();
    if (data) {
      transcriptLines.push({
        speaker: data.speaker as TranscriptSpeaker,
        text: data.text as string,
        startMs: data.startMs as number,
        endMs: data.endMs as number,
        sequenceIndex: data.sequenceIndex as number,
      });
    }
  });

  // Fetch QA pairs ordered by detectedAt ASC
  const qaSnapshot = await sessionRef
    .collection("qaPairs")
    .orderBy("detectedAt", "asc")
    .get();

  const qaPairs: QaPair[] = [];
  qaSnapshot.forEach((doc: any) => {
    const data = doc.data();
    if (data) {
      qaPairs.push({
        questionText: data.questionText as string,
        modelAnswerText: data.modelAnswerText as string,
        candidateAnswerText: data.candidateAnswerText as string | null,
        score: data.score as number | null,
        scoreRationale: data.scoreRationale as string | null,
        detectedAt: data.detectedAt as number,
      });
    }
  });

  // Fetch summary/current doc
  const summarySnap = await sessionRef
    .collection("summary")
    .doc("current")
    .get();

  let summary: SessionSummary | null = null;
  if (summarySnap.exists) {
    const data = summarySnap.data();
    if (data) {
      summary = {
        overallScore: data.overallScore as number,
        strengths: data.strengths as string[],
        weaknesses: data.weaknesses as string[],
        improvementSuggestions: data.improvementSuggestions as string[],
        generatedAt: data.generatedAt as number,
        retryCount: data.retryCount as number,
      };
    }
  }

  return { session, transcriptLines, qaPairs, summary };
}

// ── List Sessions ────────────────────────────────────────

/**
 * List assistant sessions for a user, ordered by createdAt descending.
 *
 * @param uid   - Firebase Auth user ID
 * @param limit - Maximum number of sessions to return (default 50)
 * @returns     - Array of AssistantSession documents
 */
export async function listAssistantSessions(
  uid: string,
  limit: number = 50
): Promise<AssistantSession[]> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) return [];

  const snapshot = await sessionsCol(db, uid)
    .orderBy("createdAt", "desc")
    .limit(limit)
    .get();

  const sessions: AssistantSession[] = [];
  snapshot.forEach((doc: any) => {
    sessions.push(doc.data() as AssistantSession);
  });

  console.log(`[AssistantDB] Listed ${sessions.length} session(s) for user ${uid}`);
  return sessions;
}

// ── Delete Session ───────────────────────────────────────

/**
 * Delete an assistant session and all of its subcollections.
 * Deletion order: summary docs -> qaPair docs -> transcriptLine docs -> session doc.
 *
 * Firestore does not support recursive delete from the server SDK
 * without Cloud Functions, so each subcollection doc is deleted individually.
 *
 * @param uid       - Firebase Auth user ID
 * @param sessionId - The assistant session ID
 */
export async function deleteAssistantSession(
  uid: string,
  sessionId: string
): Promise<void> {
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) throw new Error("Firestore not available — cannot delete assistant session");

  const sessionRef = sessionsCol(db, uid).doc(sessionId);

  // 1. Delete summary subcollection
  const summarySnap = await sessionRef.collection("summary").get();
  const summaryBatch = db.batch();
  summarySnap.forEach((doc: any) => {
    summaryBatch.delete(doc.ref);
  });
  if (!summarySnap.empty) await summaryBatch.commit();

  // 2. Delete qaPairs subcollection
  const qaSnap = await sessionRef.collection("qaPairs").get();
  const qaBatch = db.batch();
  qaSnap.forEach((doc: any) => {
    qaBatch.delete(doc.ref);
  });
  if (!qaSnap.empty) await qaBatch.commit();

  // 3. Delete transcriptLines subcollection
  const linesSnap = await sessionRef.collection("transcriptLines").get();
  const linesBatch = db.batch();
  linesSnap.forEach((doc: any) => {
    linesBatch.delete(doc.ref);
  });
  if (!linesSnap.empty) await linesBatch.commit();

  // 4. Delete the session document itself
  await sessionRef.delete();

  console.log(`[AssistantDB] Session ${sessionId} and all subcollections deleted for user ${uid}`);
}

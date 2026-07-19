// ============================================================
// Real end-to-end proof for the AI-assistant summary endpoint.
// - mints a genuine Firebase ID token (custom token -> REST exchange)
// - writes a real session + transcript + QA pairs to the named Firestore DB
// - calls the ACTUAL POST /api/assistant-sessions/<id>/summary over HTTP
// - prints HTTP status + parsed summary; repeats N times
// Run: NODE_OPTIONS=--use-system-ca node scripts/test/summary-e2e.mjs
// ============================================================
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import http from "node:http";
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

// Node's raw http client (unlike fetch/undici) sends "forbidden" headers
// (Sec-Fetch-*, Connection, Accept-Encoding) verbatim, so we can present the
// browser-like header set the app's getBotScore() expects (score < 50).
function postEndpoint(path, token) {
  return new Promise((res, rej) => {
    const req = http.request(
      { host: "localhost", port: 3000, path, method: "POST", headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Sec-Fetch-Site": "same-origin",
        "Sec-Fetch-Mode": "cors",
        "Sec-Fetch-Dest": "empty",
        "DNT": "1",
        "Sec-GPC": "1",
        "Upgrade-Insecure-Requests": "1",
        "Authorization": `Bearer ${token}`,
      } },
      (r) => { let d = ""; r.on("data", (c) => (d += c)); r.on("end", () => res({ status: r.statusCode, body: d })); }
    );
    req.on("error", rej);
    req.end();
  });
}

// ── load .env.local (project-root relative) ──
const root = resolve(process.cwd());
const env = {};
for (const line of readFileSync(resolve(root, ".env.local"), "utf-8").split("\n")) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("="); if (i === -1) continue;
  let v = t.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  env[t.slice(0, i).trim()] = v;
}
const API_KEY = env.NEXT_PUBLIC_FIREBASE_API_KEY;
const DB_ID = env.FIREBASE_DATABASE_ID || "interviewbanker";
const BASE = process.env.BASE_URL || "http://localhost:3000";

const sa = JSON.parse(readFileSync(resolve(root, "config/firebase-service-account.json"), "utf-8"));
const app = initializeApp({ credential: cert(sa) });
const auth = getAuth(app);
const db = getFirestore(app, DB_ID);

const uid = "e2e-summary-test-user";

async function mintIdToken() {
  const customToken = await auth.createCustomToken(uid);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.idToken) throw new Error("token exchange failed: " + JSON.stringify(j));
  return j.idToken;
}

const QA = [
  { q: "Walk me through a DCF.", a: "You project unlevered free cash flow for five to ten years, discount it and a terminal value back at WACC, then subtract net debt to get to equity value." },
  { q: "How do you calculate WACC?", a: "WACC is the weighted cost of equity and after-tax cost of debt. Cost of equity comes from CAPM, risk free plus beta times the equity risk premium." },
  { q: "What is enterprise value?", a: "Enterprise value is equity value plus total debt plus preferred and minority interest minus cash." },
];

async function seedSession(sid, { mode }) {
  // mode: "qapairs" (transcript + explicit qaPairs) | "transcript" (transcript
  // only, no qaPairs -> exercises derivation) | "empty" (near-empty -> insufficient)
  const now = Date.now();
  await db.collection("users").doc(uid).collection("assistantSessions").doc(sid).set({
    sessionId: sid, uid, interviewProcessId: null,
    startedAt: now - 600000, endedAt: now, streamsUsed: "mic",
    summaryStatus: "pending", company: "Goldman Sachs", stage: "Analyst — first round", createdAt: now - 600000,
  });
  const base = db.collection("users").doc(uid).collection("assistantSessions").doc(sid);
  const linesCol = base.collection("transcriptLines");
  const qaCol = base.collection("qaPairs");

  if (mode === "empty") {
    await linesCol.doc("line_0").set({ speaker: "Candidate", text: "um hello", startMs: 0, endMs: 0, sequenceIndex: 0 });
    return;
  }
  let seq = 0;
  for (const { q, a } of QA) {
    await linesCol.doc(`line_${seq}`).set({ speaker: "Interviewer", text: q, startMs: 0, endMs: 0, sequenceIndex: seq++ });
    await linesCol.doc(`line_${seq}`).set({ speaker: "Candidate", text: a, startMs: 0, endMs: 0, sequenceIndex: seq++ });
    if (mode === "qapairs") {
      await qaCol.doc(`qa_${seq}`).set({ questionText: q, modelAnswerText: "", candidateAnswerText: a, score: null, scoreRationale: null, detectedAt: Date.now() + seq });
    }
  }
}

async function cleanup(sid) {
  const base = db.collection("users").doc(uid).collection("assistantSessions").doc(sid);
  for (const sub of ["transcriptLines", "qaPairs", "summary"]) {
    const snap = await base.collection(sub).get();
    for (const d of snap.docs) await d.ref.delete();
  }
  await base.delete();
}

const idToken = await mintIdToken();
console.log("== minted real Firebase ID token, len", idToken.length, "==\n");

const tests = [
  { name: "A: substantial (explicit qaPairs)", mode: "qapairs", expect: "summary" },
  { name: "B: substantial (transcript-only → derived Q/A)", mode: "transcript", expect: "summary" },
  { name: "C: near-empty session", mode: "empty", expect: "insufficient" },
];

let pass = 0;
for (let i = 0; i < tests.length; i++) {
  const t = tests[i];
  const sid = "as_e2e" + Date.now().toString(36) + i;
  try {
    await seedSession(sid, { mode: t.mode });
    const resp = await postEndpoint(`/api/assistant-sessions/${sid}/summary`, idToken);
    const body = (() => { try { return JSON.parse(resp.body); } catch { return {}; } })();
    console.log(`--- ${t.name}: ${sid} -> HTTP ${resp.status} ---`);
    if (t.expect === "summary" && resp.status === 200 && body.summary) {
      const pq = body.perQuestion || [];
      const scored = pq.filter(p => p.score !== null);
      console.log("  overallScore:", body.summary.overallScore, "| perQuestion:", pq.length, "| scored:", scored.length);
      for (const p of pq) {
        console.log(`   • Q: ${p.questionText.slice(0, 48)}… score=${p.score} model=${(p.modelAnswerText || "").slice(0, 40)}…`);
      }
      if (pq.length > 0 && scored.length > 0) pass++; else console.log("  ✗ expected per-question scores");
    } else if (t.expect === "insufficient" && resp.status === 200 && body.insufficient) {
      console.log("  insufficient:", body.insufficient, "|", body.detail);
      pass++;
    } else {
      console.log("  ✗ UNEXPECTED body:", JSON.stringify(body).slice(0, 300));
    }
  } catch (e) {
    console.log(`--- ${t.name}: EXCEPTION`, e.message);
  } finally {
    await cleanup(sid).catch(() => {});
  }
  console.log("");
}
console.log(`==== RESULT: ${pass}/${tests.length} tests passed ====`);
process.exit(pass === tests.length ? 0 : 1);

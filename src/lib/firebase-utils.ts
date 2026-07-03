// ============================================================
// InterviewBanker — Firebase Utility Functions
// Gracefully returns empty results when Firebase is unavailable.
// ============================================================

import { firebase } from "@/lib/firebase";

function m() { return firebase.modules; }
function d() { return firebase.db; }

// ---- User Profile ----
export async function getUserProfile(uid: string) {
  const db = d(); const mod = m();
  if (!db || !mod) return null;
  const snap = await mod.getDoc(mod.doc(db, "users", uid));
  return snap?.exists() ? snap.data() : null;
}

export async function updateUserProfile(uid: string, data: Record<string, unknown>) {
  const db = d(); const mod = m();
  if (!db || !mod) return;
  await mod.updateDoc(mod.doc(db, "users", uid), { ...data, updatedAt: mod.serverTimestamp() });
}

// ---- Interviews ----
export async function getUserInterviews(uid: string, maxResults = 20) {
  const db = d(); const mod = m();
  if (!db || !mod) return [];
  const q = mod.query(
    mod.collection(db, "users", uid, "interviews"),
    mod.orderBy("date", "desc"),
    mod.limit(maxResults)
  );
  const snap = await mod.getDocs(q);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
}

export async function saveInterview(uid: string, data: Record<string, unknown>) {
  const db = d(); const mod = m();
  if (!db || !mod) return null;
  return mod.addDoc(mod.collection(db, "users", uid, "interviews"), { ...data, createdAt: mod.serverTimestamp() });
}

// ---- Exams ----
export async function getUserExams(uid: string, maxResults = 20) {
  const db = d(); const mod = m();
  if (!db || !mod) return [];
  const q = mod.query(mod.collection(db, "users", uid, "exams"), mod.orderBy("date", "desc"), mod.limit(maxResults));
  const snap = await mod.getDocs(q);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
}

// ---- Self-Test ----
export async function saveSelfTestResult(uid: string, data: Record<string, unknown>) {
  const db = d(); const mod = m();
  if (!db || !mod) return null;
  return mod.addDoc(mod.collection(db, "users", uid, "selfTests"), { ...data, createdAt: mod.serverTimestamp() });
}

// ---- Applications ----
export async function getUserApplications(uid: string) {
  const db = d(); const mod = m();
  if (!db || !mod) return [];
  const q = mod.query(mod.collection(db, "users", uid, "applications"), mod.orderBy("updatedAt", "desc"));
  const snap = await mod.getDocs(q);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
}

// ---- Invites ----
export async function getUserInvites(uid: string) {
  const db = d(); const mod = m();
  if (!db || !mod) return [];
  const q = mod.query(mod.collection(db, "users", uid, "invites"), mod.orderBy("createdAt", "desc"));
  const snap = await mod.getDocs(q);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return snap.docs.map((d: any) => ({ id: d.id, ...d.data() }));
}

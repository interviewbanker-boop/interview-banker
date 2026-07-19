// POST /api/users/starred-questions — Set or toggle a starred question.
// Pro/Premium gated (reuses requirePlan from auth-guard). Firestore-backed.
// Free/trial users receive 402 (the same status code as the downloads gate,
// so the client can reuse its locked-state UX patterns).

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP, requirePlan } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";

export async function GET(request: NextRequest) {
  const user = await getAuthFromRequest(request);
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!requirePlan(user, "pro")) return NextResponse.json({ error: "Pro feature" }, { status: 402 });

  try {
    const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
    await ensureAdmin();
    const db = getAdminDb();
    if (!db) return NextResponse.json({ starred: [] });
    const snap = await db.collection("users").doc(user.uid).get();
    const starred = (snap.exists ? snap.data()?.starredQuestionIds : null) || [];
    return NextResponse.json({ starred });
  } catch (e) {
    return NextResponse.json({ starred: [] }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const ip = getIP(request);
  const user = await getAuthFromRequest(request);
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!requirePlan(user, "pro")) return NextResponse.json({ error: "Pro feature" }, { status: 402 });

  const rate = checkContentEndpointRateLimit(ip, user.uid, "starred-questions");
  if (!rate.allowed) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } });

  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const action = (body.action as string) || "set";

  try {
    const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
    await ensureAdmin();
    const db = getAdminDb();
    if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 500 });

    // Read current starred set
    const snap = await db.collection("users").doc(user.uid).get();
    const current: string[] = (snap.exists ? snap.data()?.starredQuestionIds : null) || [];

    let next: string[];
    if (action === "toggle") {
      const qid = String(body.questionId || "");
      if (!qid) return NextResponse.json({ error: "Missing questionId" }, { status: 400 });
      next = current.includes(qid) ? current.filter(id => id !== qid) : [...current, qid];
    } else if (action === "delete") {
      const qid = String(body.questionId || "");
      next = current.filter(id => id !== qid);
    } else {
      // "set" — full replace
      const ids = Array.isArray(body.starred) ? body.starred.map(String) : [];
      next = ids;
    }

    await db.collection("users").doc(user.uid).set({ starredQuestionIds: next }, { merge: true });
    return NextResponse.json({ starred: next });
  } catch (e) {
    console.error("[starred-questions] persist failed:", e);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}

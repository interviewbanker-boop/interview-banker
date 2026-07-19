// GET/PATCH /api/users/profile
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

async function getUid(request: NextRequest): Promise<string | null> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  await ensureAdmin();
  const auth = getAdminAuth();
  if (!auth) return null;
  try {
    const decoded = await auth.verifyIdToken(header.slice(7));
    return decoded.uid;
  } catch { return null; }
}

export async function GET(request: NextRequest) {
  const uid = await getUid(request);
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  const doc = await db.collection("users").doc(uid).get();
  if (!doc.exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ id: doc.id, ...doc.data() });
}

export async function PATCH(request: NextRequest) {
  const uid = await getUid(request);
  if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await ensureAdmin();
  const db = getAdminDb();
  if (!db) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  const updates = await request.json();
  delete updates.uid; delete updates.role; delete updates.createdAt;
  // set(merge:true) — NOT update() — so this works even when the user doc doesn't
  // exist yet (client profile creation is rules-blocked on the named DB, and the
  // onUserCreated trigger targets the dead (default) DB). Without this, onboarding
  // answers were silently discarded to localStorage only.
  await db.collection("users").doc(uid).set(
    { uid, ...updates, updatedAt: new Date().toISOString() },
    { merge: true }
  );
  return NextResponse.json({ success: true });
}

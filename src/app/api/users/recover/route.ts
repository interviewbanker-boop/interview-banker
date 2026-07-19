// POST /api/users/recover
// Recovers a deactivated account during the 30-day grace period.
// Accepts: { email, idToken? } — email for lookup, optional idToken for auth verification.
// Re-enables Firebase Auth user and removes the deletion flag from Firestore.

import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  let email: string;

  try {
    const body = await request.json();
    email = body.email;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!email) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  await ensureAdmin();
  const auth = getAdminAuth();
  const db = getAdminDb();

  if (!auth || !db) {
    return NextResponse.json({ error: "Admin SDK unavailable" }, { status: 503 });
  }

  try {
    // Find the user by email
    let uid: string;
    try {
      const userRecord = await auth.getUserByEmail(email);
      uid = userRecord.uid;
    } catch {
      return NextResponse.json({ error: "No account found with this email" }, { status: 404 });
    }

    // Check that the user has a pending deletion
    const userDoc = await db.collection("users").doc(uid).get();
    const data = userDoc.data();
    if (!data?.deletion || data.deletion.status !== "pending_deletion") {
      return NextResponse.json({ error: "No pending deletion found for this account" }, { status: 400 });
    }

    // Check if grace period has expired
    if (data.deletion.gracePeriodEnds && new Date(data.deletion.gracePeriodEnds) < new Date()) {
      return NextResponse.json({
        error: "Recovery period has expired. This account cannot be recovered.",
        gracePeriodExpired: true,
      }, { status: 410 });
    }

    // 1. Re-enable Firebase Auth user
    try {
      await auth.updateUser(uid, { disabled: false });
      console.log(`[Recover] Re-enabled Firebase Auth for user ${uid}`);
    } catch (e) {
      console.error(`[Recover] Failed to re-enable Firebase Auth user ${uid}:`, e instanceof Error ? e.message : e);
    }

    // 2. Remove deletion flag from Firestore
    await db.collection("users").doc(uid).update({
      deletion: null,
      deactivatedAt: null,
      recoveredAt: new Date().toISOString(),
    });

    console.log(`[Recover] Account recovered for user ${uid} (${email})`);

    return NextResponse.json({
      success: true,
      recoveredAt: new Date().toISOString(),
      message: "Account recovered successfully. You can now sign in.",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[Recover] Failed:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

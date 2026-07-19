// POST /api/users/delete
// Soft-deletes the authenticated user's account (30-day grace period).
// Uses Admin SDK to: mark Firestore user as deactivated, disable + revoke the
// Firebase Auth user, and send a confirmation email. Permanent deletion happens
// automatically after the grace period via /api/cron/purge-deletions.
// Paddle billing records are NEVER touched — retained per legal requirements.

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest } from "@/lib/auth-guard";
import { getAdminAuth, getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || "noreply@www.interviewbanker.com";

async function sendDeletionEmail(to: string, gracePeriodEnds: string) {
  const apiKey = process.env.SENDGRID_API_KEY;
  if (!apiKey || apiKey.length < 10 || !to) return false;
  const readable = new Date(gracePeriodEnds).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const text = `Your InterviewBanker account deletion has been requested.\n\nYour account is now deactivated. You have until ${readable} to recover it — simply sign in again before then.\n\nAfter that date, your personal data is permanently deleted automatically. Billing records and invoices are retained per legal requirements.\n\nIf you did NOT request this, sign in immediately to cancel the deletion.\n\n— InterviewBanker Team`;
  try {
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: FROM_EMAIL, name: "InterviewBanker" },
        subject: "Account Deletion Requested — InterviewBanker",
        content: [{ type: "text/plain", value: text }],
      }),
    });
    if (res.ok) { console.log(`[Delete] ✅ Confirmation email sent to ${to}`); return true; }
    console.error(`[Delete] Confirmation email failed (${res.status}):`, (await res.text()).slice(0, 300));
  } catch (e) {
    console.error("[Delete] Confirmation email exception:", e instanceof Error ? e.message : e);
  }
  return false;
}

export async function POST(request: NextRequest) {
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  await ensureAdmin();
  const auth = getAdminAuth();
  const db = getAdminDb();
  if (!auth || !db) {
    return NextResponse.json({ error: "Admin SDK unavailable" }, { status: 503 });
  }

  try {
    const now = new Date().toISOString();
    const gracePeriodEnds = new Date(Date.now() + 30 * 86400000).toISOString();

    const deletionRecord = {
      deletedAt: now,
      gracePeriodEnds,
      status: "pending_deletion",
      email: user.email,
    };

    // 1. Persist the deletion record. Use set(merge:true) — NOT update() — because
    //    the user doc may not exist yet (client profile writes are rules-blocked
    //    until rules are deployed to the named DB, and the onUserCreated trigger
    //    targets the dead (default) DB). set(merge) creates it if missing.
    await db.collection("users").doc(user.uid).set(
      { uid: user.uid, email: user.email, deletion: deletionRecord, deactivatedAt: now },
      { merge: true }
    );
    console.log(`[Delete] Marked user ${user.uid} (${user.email}) as pending_deletion until ${gracePeriodEnds}`);

    // 2. Disable + revoke tokens so the user is signed out everywhere during grace.
    try {
      await auth.updateUser(user.uid, { disabled: true });
      await auth.revokeRefreshTokens(user.uid);
      console.log(`[Delete] Disabled + revoked tokens for user ${user.uid}`);
    } catch (e) {
      console.error(`[Delete] Failed to disable/revoke user ${user.uid}:`, e instanceof Error ? e.message : e);
      // Non-fatal — the Firestore flag is the primary deactivation mechanism.
    }

    // 3. Confirmation email (server-side, best-effort — guaranteed to fire regardless of client).
    await sendDeletionEmail(user.email || "", gracePeriodEnds);

    return NextResponse.json({
      success: true,
      deactivatedAt: now,
      gracePeriodEnds,
      message: "Account deactivated. Sign in within 30 days to recover.",
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[Delete] Failed:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

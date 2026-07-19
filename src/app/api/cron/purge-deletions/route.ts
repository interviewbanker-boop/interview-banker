// /api/cron/purge-deletions
// Automated permanent deletion of accounts whose 30-day grace period has lapsed.
// Runs on a schedule (see vercel.json). Secured by CRON_SECRET — Vercel Cron
// automatically sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set.
//
// For each expired pending_deletion account:
//   - permanently deletes the Firebase Auth user
//   - anonymizes the Firestore user doc (personal data removed, tombstone kept)
//   - deletes user subcollections
// Paddle billing/invoice records are NEVER touched.

import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

const SUBCOLLECTIONS = ["interviews", "exams", "applications", "selfTests", "invites", "quizzes"];

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed if not configured
  const header = request.headers.get("authorization") || request.headers.get("x-cron-secret") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;
  return token === secret;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function deleteSubcollections(db: any, uid: string) {
  for (const sub of SUBCOLLECTIONS) {
    try {
      const snap = await db.collection("users").doc(uid).collection(sub).limit(500).get();
      if (snap.empty) continue;
      const batch = db.batch();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      snap.docs.forEach((d: any) => batch.delete(d.ref));
      await batch.commit();
    } catch { /* best-effort per subcollection */ }
  }
}

async function purge(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureAdmin();
  const auth = getAdminAuth();
  const db = getAdminDb();
  if (!auth || !db) {
    return NextResponse.json({ error: "Admin SDK unavailable" }, { status: 503 });
  }

  const nowMs = Date.now();
  const purged: string[] = [];
  const skipped: string[] = [];
  const errors: { uid: string; error: string }[] = [];

  try {
    const snap = await db.collection("users").where("deletion.status", "==", "pending_deletion").get();
    console.log(`[Purge] ${snap.size} account(s) pending deletion`);

    for (const doc of snap.docs) {
      const uid = doc.id;
      const data = doc.data();
      const ends = data?.deletion?.gracePeriodEnds;
      if (!ends || new Date(ends).getTime() > nowMs) { skipped.push(uid); continue; }

      try {
        // 1. Permanently delete the Firebase Auth user.
        try { await auth.deleteUser(uid); } catch (e) {
          // auth/user-not-found is fine — already gone.
          const msg = e instanceof Error ? e.message : String(e);
          if (!msg.includes("user-not-found")) throw e;
        }

        // 2. Delete subcollections (personal history).
        await deleteSubcollections(db, uid);

        // 3. Anonymize the user doc — remove personal data, keep a tombstone.
        await doc.ref.set({
          uid,
          email: null, displayName: null, username: null, username_lower: null,
          country: null, photoURL: null, phone: null,
          deletion: { ...data.deletion, status: "deleted", purgedAt: new Date(nowMs).toISOString() },
          anonymized: true,
        }, { merge: false });

        purged.push(uid);
        console.log(`[Purge] ✅ Permanently deleted + anonymized ${uid}`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        errors.push({ uid, error: msg });
        console.error(`[Purge] ✗ Failed for ${uid}:`, msg);
      }
    }

    return NextResponse.json({ ok: true, purgedCount: purged.length, purged, skipped, errors });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[Purge] Fatal:", msg);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}

// Vercel Cron issues GET; allow POST too for manual/secured invocation.
export async function GET(request: NextRequest) { return purge(request); }
export async function POST(request: NextRequest) { return purge(request); }

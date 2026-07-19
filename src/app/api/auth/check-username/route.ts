// POST /api/auth/check-username
// Checks whether a username is available (not already taken in Firestore).
import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json();
    if (!username || typeof username !== "string" || username.trim().length < 2) {
      return NextResponse.json({ available: false, error: "Username must be at least 2 characters" }, { status: 400 });
    }

    const normalized = username.trim().toLowerCase();

    // Block obviously reserved usernames
    const reserved = ["admin", "support", "help", "mod", "moderator", "system", "interviewbanker", "guest", "anonymous", "root", "owner", "staff"];
    if (reserved.includes(normalized)) {
      return NextResponse.json({ available: false, error: "Username is reserved" });
    }

    await ensureAdmin();
    const db = getAdminDb();
    if (!db) {
      // If Admin DB isn't available, allow it (graceful degradation)
      return NextResponse.json({ available: true, warning: "Firestore unavailable — uniqueness not verified" });
    }

    const snapshot = await db
      .collection("users")
      .where("username", "==", normalized)
      .limit(1)
      .get();

    const available = snapshot.empty;
    return NextResponse.json({ available });
  } catch (e) {
    console.error("[CheckUsername] Failed:", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { available: true, warning: "Error checking username — proceeding" },
      { status: 500 }
    );
  }
}

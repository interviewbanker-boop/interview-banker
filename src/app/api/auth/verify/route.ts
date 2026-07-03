// POST /api/auth/verify
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, ensureAdmin } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  await ensureAdmin();
  const auth = getAdminAuth();
  if (!auth) {
    return NextResponse.json({ verified: false, error: "Firebase Admin not configured" }, { status: 503 });
  }
  try {
    const { idToken } = await request.json();
    if (!idToken) return NextResponse.json({ error: "Missing idToken" }, { status: 400 });
    const decoded = await auth.verifyIdToken(idToken);
    const user = await auth.getUser(decoded.uid);
    return NextResponse.json({ verified: true, uid: user.uid, email: user.email, displayName: user.displayName, photoURL: user.photoURL });
  } catch {
    return NextResponse.json({ verified: false, error: "Invalid token" }, { status: 401 });
  }
}

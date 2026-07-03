// POST /api/auth/session
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, ensureAdmin } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  await ensureAdmin();
  const auth = getAdminAuth();
  if (!auth) {
    return NextResponse.json({ error: "Firebase Admin not configured. Run: npm install firebase-admin" }, { status: 503 });
  }
  try {
    const { uid } = await request.json();
    if (!uid) return NextResponse.json({ error: "Missing uid" }, { status: 400 });
    await auth.getUser(uid);
    const token = await auth.createCustomToken(uid);
    return NextResponse.json({ token });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

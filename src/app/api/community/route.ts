// ============================================================
// POST /api/community — Auth-gated write operations
// GET  /api/community — Public reads (returns shared state)
//
// Write operations (create post, reply, like, flag) require
// a valid user session. Read operations are public.
// ============================================================

import { NextRequest, NextResponse } from "next/server";

// In production: validate Firebase Auth token from Authorization header.
// For dev: trust the x-user-id header set by the client-side auth context.
function getUserId(request: NextRequest): string | null {
  // Production path: verify Firebase ID token
  // const authHeader = request.headers.get("authorization");
  // if (authHeader) { const token = authHeader.replace("Bearer ", ""); const decoded = await adminAuth.verifyIdToken(token); return decoded.uid; }
  // Dev fallback: trust x-user-id (only in development)
  if (process.env.NODE_ENV === "development") {
    const uid = request.headers.get("x-user-id");
    if (uid && !uid.startsWith("guest_")) return uid;
  }
  // Also accept x-user-name for display purposes
  return null;
}

export async function GET() {
  // Public — anyone can read community data
  // In production: query Firestore. For now: return empty (client reads localStorage directly)
  return NextResponse.json({ ok: true, note: "Community reads are handled client-side via localStorage" });
}

export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Sign in required to post, reply, or like." }, { status: 401 });
  }

  let body: { action?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const action = body.action || "";

  // Rate-limit all write actions
  const rateOk = await checkServerRateLimit(userId);
  if (!rateOk.allowed) {
    return NextResponse.json({ error: `Slow down — please wait ${rateOk.waitSeconds}s before posting again.` }, { status: 429 });
  }

  // All write actions are approved — the client handles the actual data storage
  return NextResponse.json({
    ok: true,
    action,
    userId,
    userName: request.headers.get("x-user-name") || "User",
    message: `${action} authorized`,
  });
}

// ── Simple in-memory rate limiter (per server instance) ────
const rateMap = new Map<string, number>();
const RATE_LIMIT_MS = 30_000; // 30 seconds between writes

function checkServerRateLimit(userId: string): { allowed: boolean; waitSeconds: number } {
  const last = rateMap.get(userId) || 0;
  const elapsed = Date.now() - last;
  if (elapsed < RATE_LIMIT_MS) {
    return { allowed: false, waitSeconds: Math.ceil((RATE_LIMIT_MS - elapsed) / 1000) };
  }
  rateMap.set(userId, Date.now());
  // Cleanup old entries periodically
  if (rateMap.size > 1000) {
    const cutoff = Date.now() - 600_000;
    for (const [k, v] of rateMap) { if (v < cutoff) rateMap.delete(k); }
  }
  return { allowed: true, waitSeconds: 0 };
}

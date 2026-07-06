// ============================================================
// POST /api/community — Auth-gated write operations
// GET  /api/community — Public reads (returns shared state)
//
// Write operations (create post, reply, like, flag) require
// a validated Firebase Auth token server-side.
// Read operations are public.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkWriteRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

export async function GET(request: NextRequest) {
  // Public — anyone can read community data, but rate-limit
  const ip = getIP(request);
  const rate = checkWriteRateLimit(`community-read:${ip}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }
  // In production: query Firestore. For now: return empty (client reads localStorage directly)
  return NextResponse.json({ ok: true, note: "Community reads are handled client-side via localStorage" });
}

export async function POST(request: NextRequest) {
  // 1. Bot check
  if (getBotScore(request) >= 70) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Real Firebase Auth token verification (replaces dev-only x-user-id)
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Sign in required to post, reply, or like." }, { status: 401 });
  }

  let body: { action?: string };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const action = body.action || "";

  // Rate-limit all write actions (per-user)
  const rateOk = checkWriteRateLimit(user.uid);
  if (!rateOk.allowed) {
    return NextResponse.json(
      { error: `Slow down — please wait ${rateOk.resetSeconds}s before posting again.` },
      { status: 429, headers: { "Retry-After": String(rateOk.resetSeconds) } }
    );
  }

  // All write actions are approved — the client handles the actual data storage
  return NextResponse.json({
    ok: true,
    action,
    userId: user.uid,
    message: `${action} authorized`,
  });
}

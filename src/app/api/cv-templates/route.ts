// ============================================================
// GET /api/cv-templates — List all CV templates with metadata.
// Auth-gated: requires a valid Firebase token (any logged-in user, Free+).
// ============================================================

import { NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";
import { CV_TEMPLATES } from "@/lib/cvTemplates";

export async function GET(request: Request) {
  const ip = getIP(request);

  // ── Auth check — any logged-in user (free+) ────────────────
  const user = await getAuthFromRequest(request);
  if (!user) {
    return new NextResponse(
      JSON.stringify({ error: "Authentication required" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Rate limiting (per-user) ───────────────────────────────
  const rate = checkContentEndpointRateLimit(ip, user.uid, "cv-templates");
  if (!rate.allowed) {
    return new NextResponse(
      JSON.stringify({ error: "Rate limit exceeded", retryAfter: rate.resetSeconds }),
      { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rate.resetSeconds) } }
    );
  }

  // ── Return template listing ────────────────────────────────
  return NextResponse.json({ templates: CV_TEMPLATES }, { status: 200 });
}

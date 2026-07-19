// ============================================================
// GET /api/courses — List all modules and lessons.
// Auth-gated: requires a valid Firebase token (any logged-in user).
// Public metadata only — slide images are served via a separate route.
// ============================================================

import { NextResponse } from "next/server";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";
import { COURSE_MODULES } from "@/lib/courseManifest";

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
  const rate = checkContentEndpointRateLimit(ip, user.uid, "courses");
  if (!rate.allowed) {
    return new NextResponse(
      JSON.stringify({ error: "Rate limit exceeded", retryAfter: rate.resetSeconds }),
      { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rate.resetSeconds) } }
    );
  }

  // ── Return course listing (metadata only, no slide URLs) ──
  // Strip internal fields (viewerSource, slidesDir, basePath) from
  // the public response — the client only needs IDs, titles, counts.
  const modules = COURSE_MODULES.map((m) => ({
    moduleId: m.moduleId,
    title: m.title,
    description: m.description,
    lessons: m.lessons.map((l) => ({
      lessonId: l.lessonId,
      title: l.title,
      totalSlides: l.totalSlides,
      hasPdf: l.hasPdf,
    })),
  }));

  return NextResponse.json({ modules }, { status: 200 });
}

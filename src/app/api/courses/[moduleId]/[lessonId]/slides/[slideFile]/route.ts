// ============================================================
// GET /api/courses/[moduleId]/[lessonId]/slides/[slideFile]
// Serve individual slide images with auth verification.
// This is the PRIMARY content gate — images cannot be accessed
// without a valid Firebase token.
// ============================================================

import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";
import { LESSONS_BY_ID } from "@/lib/courseManifest";

// ── Path to course content on disk ────────────────────────────
const OUT_DIR = path.resolve(process.cwd(), "out");

/** Validate slideFile is safe (no path traversal, only PNGs). */
function isValidSlideFile(file: string): boolean {
  // Only allow slide-NN.png or slide_N.png patterns
  return /^slide[_-]\d{1,2}\.png$/.test(file);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ moduleId: string; lessonId: string; slideFile: string }> }
) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- moduleId is part of route params, validated via lesson lookup
  const { moduleId: _moduleId, lessonId, slideFile } = await params;
  const ip = getIP(request);

  // ── Validate inputs ────────────────────────────────────────
  if (!isValidSlideFile(slideFile)) {
    return new NextResponse(
      JSON.stringify({ error: "Invalid slide file" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const lesson = LESSONS_BY_ID.get(lessonId);
  if (!lesson) {
    return new NextResponse(
      JSON.stringify({ error: "Lesson not found" }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Auth check — any logged-in user (free+) ────────────────
  const user = await getAuthFromRequest(request);
  if (!user) {
    return new NextResponse(
      JSON.stringify({ error: "Authentication required" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Rate limiting (per-user) ───────────────────────────────
  // 60/min: a single lesson loads many slide files in quick succession.
  const rate = checkContentEndpointRateLimit(ip, user.uid, "course-slide", 60);
  if (!rate.allowed) {
    return new NextResponse(
      JSON.stringify({ error: "Rate limit exceeded", retryAfter: rate.resetSeconds }),
      { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rate.resetSeconds) } }
    );
  }

  // ── Resolve and serve the file ─────────────────────────────
  const slidePath = path.join(OUT_DIR, lesson.basePath, lesson.slidesDir, slideFile);

  // Prevent path traversal (double-check resolved path is within OUT_DIR)
  const resolvedPath = path.resolve(slidePath);
  if (!resolvedPath.startsWith(OUT_DIR)) {
    return new NextResponse(
      JSON.stringify({ error: "Invalid path" }),
      { status: 403, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!fs.existsSync(resolvedPath)) {
    return new NextResponse(
      JSON.stringify({ error: "Slide not found" }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Serve the image ────────────────────────────────────────
  const buffer = fs.readFileSync(resolvedPath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, max-age=300, immutable",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

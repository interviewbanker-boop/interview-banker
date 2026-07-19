// ============================================================
// GET /api/cv-templates/[templateId]/file
// Serve the PDF file for download with auth verification.
// ============================================================

import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";
import { getAuthFromRequest, getIP } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";
import { CV_TEMPLATES_BY_ID } from "@/lib/cvTemplates";

const CV_DIR = path.resolve(process.cwd(), "CV templates");

export async function GET(
  request: Request,
  { params }: { params: Promise<{ templateId: string }> }
) {
  const { templateId } = await params;
  const ip = getIP(request);

  // ── Validate template exists ───────────────────────────────
  const template = CV_TEMPLATES_BY_ID.get(templateId);
  if (!template) {
    return new NextResponse(
      JSON.stringify({ error: "Template not found" }),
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
  const rate = checkContentEndpointRateLimit(ip, user.uid, "cv-template-file");
  if (!rate.allowed) {
    return new NextResponse(
      JSON.stringify({ error: "Rate limit exceeded", retryAfter: rate.resetSeconds }),
      { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rate.resetSeconds) } }
    );
  }

  // ── Serve the PDF ──────────────────────────────────────────
  const filePath = path.resolve(CV_DIR, template.fileName);
  if (!filePath.startsWith(CV_DIR) || !fs.existsSync(filePath)) {
    return new NextResponse(
      JSON.stringify({ error: "File not found" }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  const buffer = fs.readFileSync(filePath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(template.fileName)}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

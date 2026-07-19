// ============================================================
// GET /api/resources/downloads/[...path]
// Serve individual rebranded resource files for download.
// Auth-gated: Pro+ users only.
// ============================================================

import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";
import { getAuthFromRequest, getIP, requirePlan } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";

const REBRANDED_DIR = path.resolve(process.cwd(), "IB resources - rebranded");

const CONTENT_TYPES: Record<string, string> = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".pdf": "application/pdf",
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathSegments } = await params;
  const ip = getIP(request);

  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  // Pro+ gate
  if (!requirePlan(user, "pro")) {
    return NextResponse.json(
      { error: "Upgrade to Pro or Premium to download resources" },
      { status: 402 }
    );
  }

  const rate = checkContentEndpointRateLimit(ip, user.uid, "resource-download");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded", retryAfter: rate.resetSeconds },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  const relativePath = pathSegments.join("/");
  const filePath = path.resolve(REBRANDED_DIR, relativePath);

  if (!filePath.startsWith(REBRANDED_DIR)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 403 });
  }

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = CONTENT_TYPES[ext] || "application/octet-stream";
  const fileName = path.basename(filePath);
  const stat = fs.statSync(filePath);
  const buffer = fs.readFileSync(filePath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(fileName)}"`,
      "Content-Length": String(stat.size),
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

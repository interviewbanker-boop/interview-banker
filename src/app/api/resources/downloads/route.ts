// ============================================================
// GET /api/resources/downloads
// List all rebranded resource files grouped by module.
// Auth-gated: Pro+ users only (Free tier cannot access downloads).
// ============================================================

import { NextResponse } from "next/server";
import * as fs from "fs";
import * as path from "path";
import { getAuthFromRequest, getIP, requirePlan } from "@/lib/auth-guard";
import { checkContentEndpointRateLimit } from "@/lib/rateLimit";

const REBRANDED_DIR = path.resolve(process.cwd(), "IB resources - rebranded");

/** Map folder names like "Module 1" to descriptive titles matching the Course Library. */
const MODULE_TITLES: Record<string, string> = {
  "Module 1": "Module 1: Action Plan & Quick Start Guide",
  "Module 2": "Module 2: Resume Walkthrough Tutorials",
  "Module 3": "Module 3: Fit Questions & Discussing Markets & Deals",
  "Module 4": "Module 4: Technical Questions & Answers",
  "Module 5": "Module 5: Interactive Quizzes",
  "Module 6": "Module 6: Case Study Exercises",
};

interface FileEntry {
  name: string;
  path: string;
  type: string;
  sizeBytes: number;
  sizeFormatted: string;
}

interface ModuleGroup {
  moduleName: string;
  files: FileEntry[];
}

function formatSize(bytes: number): string {
  if (bytes > 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return Math.round(bytes / 1024) + " KB";
}

function getType(ext: string): string {
  switch (ext) {
    case ".docx": return "Word";
    case ".xlsx": return "Excel";
    case ".pdf": return "PDF";
    default: return ext.toUpperCase();
  }
}

function scanDirectory(): ModuleGroup[] {
  const modules: Record<string, FileEntry[]> = {};

  function walk(dir: string, folderName: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath, entry.name);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if ([".docx", ".xlsx", ".pdf"].includes(ext)) {
          const stat = fs.statSync(fullPath);
          const relPath = path.relative(REBRANDED_DIR, fullPath).replace(/\\/g, "/");
          // Use descriptive title if available, fall back to folder name
          const displayName = MODULE_TITLES[folderName] || folderName;
          if (!modules[displayName]) modules[displayName] = [];
          modules[displayName].push({
            name: entry.name,
            path: relPath,
            type: getType(ext),
            sizeBytes: stat.size,
            sizeFormatted: formatSize(stat.size),
          });
        }
      }
    }
  }

  const topEntries = fs.readdirSync(REBRANDED_DIR, { withFileTypes: true });
  for (const entry of topEntries) {
    if (entry.isDirectory()) {
      walk(path.join(REBRANDED_DIR, entry.name), entry.name);
    }
  }

  // Sort by module number
  return Object.entries(modules)
    .sort(([a], [b]) => {
      const aNum = parseInt((a.match(/Module (\d+)/) || ["", "99"])[1]);
      const bNum = parseInt((b.match(/Module (\d+)/) || ["", "99"])[1]);
      return aNum - bNum;
    })
    .map(([moduleName, files]) => ({
      moduleName,
      files: files.sort((a, b) => a.name.localeCompare(b.name)),
    }));
}

export async function GET(request: Request) {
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

  const rate = checkContentEndpointRateLimit(ip, user.uid, "resource-downloads");
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded", retryAfter: rate.resetSeconds },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  const modules = scanDirectory();
  const totalFiles = modules.reduce((s, m) => s + m.files.length, 0);

  return NextResponse.json({ modules, totalFiles });
}

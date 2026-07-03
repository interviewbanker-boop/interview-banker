// ============================================================
// InterviewBanker — Ingested Jobs Persistence Layer
// Server-side module: reads/writes ATS-ingested jobs to disk.
// In production, replace with a database (Firestore, Postgres, etc.).
// ============================================================

import { type JobListing } from "./jobPipeline";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const JOBS_FILE = path.join(DATA_DIR, "ingested-jobs.json");

export interface IngestedJobsStore {
  lastIngestion: string;
  lastIngestionDurationMs: number;
  sourcesRun: number;
  sourcesFailed: number;
  errors: string[];
  jobs: JobListing[];
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadIngestedJobs(): IngestedJobsStore {
  try {
    ensureDataDir();
    if (!fs.existsSync(JOBS_FILE)) {
      return {
        lastIngestion: "",
        lastIngestionDurationMs: 0,
        sourcesRun: 0,
        sourcesFailed: 0,
        errors: [],
        jobs: [],
      };
    }
    const raw = fs.readFileSync(JOBS_FILE, "utf-8");
    const data: IngestedJobsStore = JSON.parse(raw);
    return data;
  } catch {
    return {
      lastIngestion: "",
      lastIngestionDurationMs: 0,
      sourcesRun: 0,
      sourcesFailed: 0,
      errors: [],
      jobs: [],
    };
  }
}

export function saveIngestedJobs(data: IngestedJobsStore): void {
  ensureDataDir();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(data, null, 2), "utf-8");
}

/** Auto-archive stale jobs (not verified in 14+ days) and remove old archived (30+ days). */
export function cleanupStaleJobs(store: IngestedJobsStore): IngestedJobsStore {
  const now = Date.now();
  const fourteenDays = 14 * 24 * 60 * 60 * 1000;
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;

  const cleaned = store.jobs
    .filter(j => {
      // Remove archived jobs older than 30 days
      if (j.status === "archived") {
        const archivedAt = new Date(j.lastVerifiedAt).getTime();
        return now - archivedAt < thirtyDays;
      }
      return true;
    })
    .map(j => {
      // Mark active jobs as stale if not verified in 14 days
      if (j.status === "active") {
        const verifiedAt = new Date(j.lastVerifiedAt).getTime();
        if (now - verifiedAt > fourteenDays) {
          return { ...j, status: "stale" as const };
        }
      }
      // Archive stale jobs if not updated in 30 days
      if (j.status === "stale") {
        const verifiedAt = new Date(j.lastVerifiedAt).getTime();
        if (now - verifiedAt > thirtyDays) {
          return { ...j, status: "archived" as const };
        }
      }
      return j;
    });

  return { ...store, jobs: cleaned };
}

/** Merge new listings into store: dedup by company+title+city, keep existing status if already present. */
export function mergeListings(
  store: IngestedJobsStore,
  newListings: JobListing[],
  ingestionResult: { sourcesRun: number; sourcesFailed: number; durationMs: number; errors: string[] }
): IngestedJobsStore {
  const existingKeys = new Set(
    store.jobs.map(j => `${j.company}|${j.title}|${j.city}`.toLowerCase())
  );

  const merged = [...store.jobs];

  for (const listing of newListings) {
    const key = `${listing.company}|${listing.title}|${listing.city}`.toLowerCase();
    if (!existingKeys.has(key)) {
      merged.push(listing);
      existingKeys.add(key);
    }
    // If it already exists, keep the existing version (preserves status/verification)
  }

  return cleanupStaleJobs({
    lastIngestion: new Date().toISOString(),
    lastIngestionDurationMs: ingestionResult.durationMs,
    sourcesRun: ingestionResult.sourcesRun,
    sourcesFailed: ingestionResult.sourcesFailed,
    errors: ingestionResult.errors,
    jobs: merged,
  });
}

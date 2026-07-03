// ============================================================
// POST /api/jobs/ingest — Run the full ATS ingestion pipeline
// GET  /api/jobs/ingest — Return currently stored ingested jobs
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { runFullIngestion, getSourceSummary } from "@/lib/jobPipeline";
import {
  loadIngestedJobs,
  mergeListings,
} from "@/lib/ingestedJobs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const trigger = body.trigger || "manual";

    // Run the full pipeline
    const result = await runFullIngestion();

    // Merge with existing store
    const store = loadIngestedJobs();
    const updated = mergeListings(store, result.listings, {
      sourcesRun: result.sourcesRun,
      sourcesFailed: result.sourcesFailed,
      durationMs: result.durationMs,
      errors: result.errors,
    });

    // Save to disk
    const { saveIngestedJobs } = await import("@/lib/ingestedJobs");
    saveIngestedJobs(updated);

    const sourceSummary = getSourceSummary();

    return NextResponse.json({
      success: true,
      trigger,
      ingestion: {
        totalFetched: result.totalFetched,
        afterDedup: result.afterDedup,
        afterFilter: result.afterFilter,
        newJobsAdded: updated.jobs.length - (loadIngestedJobs().jobs.length || 0),
        totalStored: updated.jobs.length,
        sourcesRun: result.sourcesRun,
        sourcesFailed: result.sourcesFailed,
        errors: result.errors,
        durationMs: result.durationMs,
      },
      sourceSummary,
      lastIngestion: updated.lastIngestion,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Ingestion failed",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get("region") || "All";
  const industry = searchParams.get("industry") || "All";
  const status = searchParams.get("status") || "active";
  const limit = Math.min(parseInt(searchParams.get("limit") || "100"), 500);
  const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

  const store = loadIngestedJobs();

  let jobs = [...store.jobs];

  // Apply filters
  if (region !== "All") jobs = jobs.filter(j => j.region === region);
  if (industry !== "All") jobs = jobs.filter(j => j.industry === industry);
  if (status !== "All") jobs = jobs.filter(j => j.status === status);
  // Default: only show active + stale (hide archived)
  if (!searchParams.has("status")) {
    jobs = jobs.filter(j => j.status !== "archived");
  }

  // Paginate
  const total = jobs.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const start = (page - 1) * limit;
  const results = jobs.slice(start, start + limit);

  return NextResponse.json({
    total,
    page,
    totalPages,
    limit,
    lastIngestion: store.lastIngestion,
    sourcesRun: store.sourcesRun,
    sourcesFailed: store.sourcesFailed,
    jobs: results,
  });
}

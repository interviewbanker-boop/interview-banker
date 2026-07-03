// GET  /api/jobs?region=&industry=&seniority=&city=&search=&limit=20&page=1
//      Returns regional reference listings + ATS-ingested jobs merged.
// POST /api/jobs — trigger data refresh (delegates to /api/jobs/ingest)

import { NextRequest, NextResponse } from "next/server";
import { REGIONAL_JOBS, REGIONS } from "@/lib/jobsByRegion";
import { loadIngestedJobs } from "@/lib/ingestedJobs";
import { getSourceSummary } from "@/lib/jobPipeline";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const region = searchParams.get("region") || "All";
  const industry = searchParams.get("industry") || "All";
  const seniority = searchParams.get("seniority") || "All";
  const search = searchParams.get("search") || "";
  const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
  const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);

  // Load regional data
  let jobs = [...REGIONAL_JOBS];

  // Load ATS metadata for response
  let atsStore: { jobs: Array<{ status: string }>; lastIngestion: string };
  try {
    atsStore = loadIngestedJobs();
  } catch {
    atsStore = { jobs: [], lastIngestion: "" };
  }

  // Filter
  if (region !== "All") jobs = jobs.filter(j => j.region === region);
  if (industry !== "All") jobs = jobs.filter(j => j.industry === industry);
  if (seniority !== "All") jobs = jobs.filter(j => j.seniority === seniority);
  if (search) {
    const q = search.toLowerCase();
    jobs = jobs.filter(j =>
      j.company.toLowerCase().includes(q) ||
      j.position.toLowerCase().includes(q) ||
      j.city.toLowerCase().includes(q)
    );
  }

  const total = jobs.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const results = jobs.slice(start, start + limit);

  const sourceSummary = getSourceSummary();

  return NextResponse.json({
    total,
    page,
    totalPages,
    limit,
    regions: REGIONS,
    jobs: results,
    lastUpdated: new Date().toISOString(),
    atsIngestedCount: atsStore.jobs.filter(j => j.status !== "archived").length,
    atsLastIngestion: atsStore.lastIngestion || null,
    sourceSummary,
    note: "Regional listings are reference/directory data. ATS listings (via /api/jobs/ingest) are live employer feeds.",
  });
}

export async function POST() {
  // Delegate to the real ingestion pipeline
  try {
    const { runFullIngestion } = await import("@/lib/jobPipeline");
    const { loadIngestedJobs, mergeListings, saveIngestedJobs } = await import("@/lib/ingestedJobs");

    const result = await runFullIngestion();
    const store = loadIngestedJobs();
    const updated = mergeListings(store, result.listings, {
      sourcesRun: result.sourcesRun,
      sourcesFailed: result.sourcesFailed,
      durationMs: result.durationMs,
      errors: result.errors,
    });
    saveIngestedJobs(updated);

    return NextResponse.json({
      success: true,
      status: "refreshed",
      total: updated.jobs.length,
      regionalTotal: REGIONAL_JOBS.length,
      lastUpdated: new Date().toISOString(),
      ingestion: {
        fetched: result.totalFetched,
        afterDedup: result.afterDedup,
        newAdded: result.afterFilter,
        sourcesRun: result.sourcesRun,
        sourcesFailed: result.sourcesFailed,
        errors: result.errors,
        durationMs: result.durationMs,
      },
      breakdown: {
        "North America": REGIONAL_JOBS.filter(j => j.region === "North America").length,
        "Europe": REGIONAL_JOBS.filter(j => j.region === "Europe").length,
        "Asia": REGIONAL_JOBS.filter(j => j.region === "Asia").length,
        "Oceania": REGIONAL_JOBS.filter(j => j.region === "Oceania").length,
        "South America": REGIONAL_JOBS.filter(j => j.region === "South America").length,
      },
      note: "Ingested from employer ATS feeds (Lever, Greenhouse, SmartRecruiters). LinkedIn/Indeed/Glassdoor excluded per ToS.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        error: error instanceof Error ? error.message : "Ingestion failed",
      },
      { status: 500 }
    );
  }
}

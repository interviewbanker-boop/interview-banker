"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import { REGIONAL_JOBS, REGIONS, type RegionalJob } from "@/lib/jobsByRegion";
import type { JobListing } from "@/lib/jobPipeline";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, ExternalLinkIcon, CheckIcon } from "@/components/icons";
import { useAuth } from "@/lib/useAuth";
import { cn } from "@/lib/utils";

const JOBS_PER_PAGE = 15;
const CATEGORIES = ["All Jobs","Investment Banking","Private Equity","Hedge Fund","Fintech","Consulting","Internships"];
const INDUSTRIES = ["All","Investment Banking","Private Equity","Hedge Fund","Fintech","Consulting","Investment Company","Venture Capital","Sovereign Wealth Fund"];
const SENIORITIES = ["All","Intern","Analyst","Associate","VP","MD"];

/** Unified display row — ATS jobs or regional reference listings */
interface DisplayJob {
  id: string | number;
  company: string;
  region: string;
  city: string;
  industry: string;
  position: string;
  seniority: string;
  type: string;
  deadline: string;
  source: string;
  sourceUrl: string;
  status: "active" | "stale" | "archived" | "unverified";
  lastVerifiedAt: string;
  isAts: boolean;
}

/** Convert ATS JobListing to DisplayJob */
function atsToDisplay(j: JobListing): DisplayJob {
  return {
    id: j.id, company: j.company, region: j.region, city: j.city,
    industry: j.industry, position: j.title, seniority: j.level,
    type: "Full-time", deadline: "Rolling", source: j.source, sourceUrl: j.applyUrl,
    status: j.status, lastVerifiedAt: j.lastVerifiedAt, isAts: true,
  };
}

/** Convert RegionalJob to DisplayJob */
function regionalToDisplay(j: RegionalJob): DisplayJob {
  return {
    id: `ref-${j.id}`, company: j.company, region: j.region, city: j.city,
    industry: j.industry, position: j.position, seniority: j.seniority,
    type: j.type, deadline: j.deadline, source: j.source, sourceUrl: j.sourceUrl,
    status: j.status, lastVerifiedAt: j.lastVerifiedAt, isAts: false,
  };
}

export default function CampusPage() {
  const { user } = useAuth();
  const isGuest = user?.isGuest;
  const [region, setRegion] = useState("All");
  const [category, setCategory] = useState("All Jobs");
  const [search, setSearch] = useState("");
  const [industry, setIndustry] = useState("All");
  const [seniority, setSeniority] = useState("All");
  const [page, setPage] = useState(1);
  const [atsJobs, setAtsJobs] = useState<DisplayJob[]>([]);
  const [atsMeta, setAtsMeta] = useState<{ lastIngestion: string; total: number } | null>(null);
  const [loadingAts, setLoadingAts] = useState(true);

  // Fetch ATS-ingested jobs on mount
  useEffect(() => {
    let cancelled = false;
    async function fetchAts() {
      try {
        const res = await fetch("/api/jobs/ingest?limit=500&status=All");
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const jobs: DisplayJob[] = (data.jobs || []).map(atsToDisplay);
        setAtsJobs(jobs);
        setAtsMeta({ lastIngestion: data.lastIngestion, total: data.total });
      } catch { /* network unavailable — fine, show regional only */ }
      finally { if (!cancelled) setLoadingAts(false); }
    }
    fetchAts();
    return () => { cancelled = true; };
  }, []);

  // Merge ATS jobs (verified first) with regional directory (reference)
  const allJobs = useMemo(() => {
    // Dedup: ATS jobs take priority over regional with same company+position+city
    const atsKeys = new Set(atsJobs.map(j => `${j.company}|${j.position}|${j.city}`.toLowerCase()));
    const regionals = REGIONAL_JOBS
      .map(regionalToDisplay)
      .filter(j => !atsKeys.has(`${j.company}|${j.position}|${j.city}`.toLowerCase()));
    return [...atsJobs, ...regionals];
  }, [atsJobs]);

  const filtered = useMemo(() => {
    let jobs = [...allJobs];
    if (region !== "All") jobs = jobs.filter(j => j.region === region);
    if (category === "Internships") jobs = jobs.filter(j => j.type === "Internship" || j.type === "Summer" || j.type === "Off-cycle" || j.type === "Internship");
    else if (category !== "All Jobs") jobs = jobs.filter(j => j.industry === category);
    if (industry !== "All") jobs = jobs.filter(j => j.industry === industry);
    if (seniority !== "All") jobs = jobs.filter(j => j.seniority === seniority);
    if (search) {
      const q = search.toLowerCase();
      jobs = jobs.filter(j => j.company.toLowerCase().includes(q) || j.position.toLowerCase().includes(q) || j.city.toLowerCase().includes(q));
    }
    return jobs;
  }, [allJobs, region, category, industry, seniority, search]);

  const totalPages = Math.ceil(filtered.length / JOBS_PER_PAGE);
  const displayed = filtered.slice((page - 1) * JOBS_PER_PAGE, page * JOBS_PER_PAGE);
  const setR = (r: string) => { setRegion(r); setPage(1); };
  const setC = (c: string) => { setCategory(c); setPage(1); };
  const verifiedCount = atsJobs.filter(j => j.status === "active").length;
  const refCount = REGIONAL_JOBS.length;

  return (
    <>
      <Header navItems={navItems} />
      <main className="pt-16">
        <section className="bg-white border-b border-border">
          <div className="container-page py-6">
            <h1 className="text-2xl font-bold">Finance Jobs Board</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {allJobs.length}+ positions across {REGIONS.length - 1} regions.
              {verifiedCount > 0 && <span className="text-green-600 font-medium"> {verifiedCount} verified from employer ATS feeds</span>}
              {refCount > 0 && <span> + {refCount} reference listings from firm directories</span>}
              {loadingAts && <span className="text-amber-600"> · Loading live listings…</span>}
            </p>

            {/* Region Tabs */}
            <div className="flex gap-1 mt-3 overflow-x-auto pb-1">
              {REGIONS.map(r => <button key={r} onClick={() => setR(r)} className={cn("text-xs px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors", region === r ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent")}>{r === "All" ? "🌍 All Regions" : r}</button>)}
            </div>

            {/* Category Tabs */}
            <div className="flex gap-1 mt-2 overflow-x-auto pb-1">
              {CATEGORIES.map(c => <button key={c} onClick={() => setC(c)} className={cn("text-[11px] px-2.5 py-1 rounded-full font-medium whitespace-nowrap transition-colors", category === c ? "bg-gray-900 text-white" : "bg-muted text-muted-foreground hover:bg-accent")}>{c}</button>)}
            </div>
          </div>
        </section>

        {/* Filters */}
        <section className="bg-muted/30 border-b border-border">
          <div className="container-page py-3">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative w-48">
                <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input type="text" placeholder="Search company, role, city…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="w-full pl-9 pr-3 py-2 text-xs border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20" />
              </div>
              <select value={industry} onChange={e => { setIndustry(e.target.value); setPage(1); }} className="text-xs border border-border rounded-lg px-3 py-2 bg-white">{INDUSTRIES.map(i => <option key={i}>{i === "All" ? "All Industries" : i}</option>)}</select>
              <select value={seniority} onChange={e => { setSeniority(e.target.value); setPage(1); }} className="text-xs border border-border rounded-lg px-3 py-2 bg-white">{SENIORITIES.map(s => <option key={s}>{s === "All" ? "All Levels" : s}</option>)}</select>
              <span className="text-xs text-muted-foreground ml-auto">{filtered.length} jobs</span>
            </div>
          </div>
        </section>

        {/* Table */}
        <section className="py-6 bg-white min-h-[400px]">
          <div className="container-page">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-border bg-muted/20">
                    {["Status","Company","City","Region","Industry","Position","Level","Type","Deadline","Source","Apply"].map(h => <th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {displayed.map(j => (
                    <tr key={j.id} className={cn("border-b border-border hover:bg-muted/10 transition-colors", j.status === "stale" && "opacity-60")}>
                      <td className="p-3">
                        {j.isAts && j.status === "active" ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-700" title={`Verified ${j.lastVerifiedAt?.split("T")[0] || ""}`}>
                            <CheckIcon size={10} className="text-green-600"/> Verified
                          </span>
                        ) : j.status === "stale" ? (
                          <span className="text-[9px] font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Stale</span>
                        ) : j.status === "unverified" ? (
                          <span className="text-[9px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Reference</span>
                        ) : null}
                      </td>
                      <td className="p-3 font-medium text-foreground text-xs">{j.company}</td>
                      <td className="p-3 text-[10px] text-muted-foreground whitespace-nowrap">{j.city}</td>
                      <td className="p-3 text-[10px] text-muted-foreground whitespace-nowrap">{j.region}</td>
                      <td className="p-3"><span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",
                        j.industry==="Investment Banking"?"bg-blue-50 text-blue-600":j.industry==="Private Equity"?"bg-purple-50 text-purple-600":j.industry==="Hedge Fund"?"bg-amber-50 text-amber-600":j.industry==="Fintech"?"bg-green-50 text-green-600":"bg-gray-50 text-gray-600")}>{j.industry}</span></td>
                      <td className="p-3 text-xs max-w-[200px] truncate">{j.position}</td>
                      <td className="p-3"><span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",j.seniority==="Intern"?"bg-green-50 text-green-600":"bg-blue-50 text-blue-600")}>{j.seniority}</span></td>
                      <td className="p-3 text-[10px] text-muted-foreground">{j.type}</td>
                      <td className="p-3 text-[10px] text-muted-foreground whitespace-nowrap">{j.deadline}</td>
                      <td className="p-3">
                        <a href={j.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary font-medium hover:underline inline-flex items-center gap-1">
                          {j.isAts ? "ATS" : j.source}<ExternalLinkIcon size={10}/>
                        </a>
                      </td>
                      <td className="p-3">
                        {isGuest ? (
                          <Link href="/auth/login" className="text-[10px] bg-gradient-brand text-white px-3 py-1.5 rounded-full font-medium hover:opacity-90 whitespace-nowrap">Sign In to Apply</Link>
                        ) : (
                          <button
                            onClick={() => {
                              const existing = localStorage.getItem("ib_applications");
                              const apps = existing ? JSON.parse(existing) : [];
                              apps.unshift({
                                id: Date.now().toString(36), company: j.company, role: j.position,
                                location: j.city, industry: j.industry, status: "Saved",
                                appliedDate: new Date().toISOString().split("T")[0], link: j.sourceUrl,
                                notes: "", feedback: "", completedDate: "", offerDetails: "", interviewRounds: 0, interviewStage: "", exams: [],
                              });
                              localStorage.setItem("ib_applications", JSON.stringify(apps));
                              alert(`Added ${j.company} to your Application Tracker!`);
                            }}
                            className="text-[10px] bg-green-600 text-white px-3 py-1.5 rounded-full font-medium hover:bg-green-700 transition-colors whitespace-nowrap"
                          >+ Track</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filtered.length === 0 && <div className="text-center py-20 text-muted-foreground text-sm">No jobs match your filters.</div>}

            {/* Pagination */}
            {totalPages > 1 && <div className="mt-8 flex items-center justify-between"><span className="text-xs text-muted-foreground">Page {page} of {totalPages} ({filtered.length} jobs)</span><div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-8 h-8 rounded-lg border border-border flex items-center justify-center disabled:opacity-30 hover:bg-accent"><ChevronLeftIcon size={14}/></button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => { const p = page <= 3 ? i + 1 : page >= totalPages - 2 ? totalPages - 4 + i : page - 2 + i; if (p < 1 || p > totalPages) return null; return <button key={p} onClick={() => setPage(p)} className={cn("w-8 h-8 rounded-lg text-xs font-medium transition-colors", page === p ? "bg-primary text-white" : "hover:bg-accent")}>{p}</button>; })}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-8 h-8 rounded-lg border border-border flex items-center justify-center disabled:opacity-30 hover:bg-accent"><ChevronRightIcon size={14}/></button>
            </div></div>}
          </div>
        </section>

        {/* Footer — honest data source attribution */}
        <section className="py-6 bg-muted/20 border-t border-border">
          <div className="container-page text-center text-xs text-muted-foreground space-y-1">
            <p>
              <strong>Verified listings:</strong> Automatically ingested from employer ATS feeds (Lever, Greenhouse, SmartRecruiters public APIs).
              <strong> Reference listings:</strong> Firm directory data showing typical roles at finance employers — source links are search pages, not live postings.
            </p>
            <p>
              Excluded: LinkedIn, Indeed, Glassdoor (ToS prohibits scraping; no public API available).
              Workday-based career sites (Goldman Sachs, Morgan Stanley, Blackstone, KKR) have no standard public API.
            </p>
            <p className="flex items-center justify-center gap-2 flex-wrap">
              <Link href="/api/jobs" className="text-primary hover:underline">Jobs API</Link>
              <span>·</span>
              <Link href="/api/jobs/ingest" className="text-primary hover:underline">Ingested Listings</Link>
              <span>·</span>
              <span className={atsMeta ? "text-green-600" : "text-muted-foreground"}>
                {atsMeta ? `Last ATS sync: ${new Date(atsMeta.lastIngestion).toLocaleString()} · ${atsMeta.total} live listings` : "No ATS sync yet — showing reference directory"}
              </span>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

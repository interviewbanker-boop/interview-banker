"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { REGIONAL_JOBS, REGIONS } from "@/lib/jobsByRegion";
import { cn } from "@/lib/utils";

const PER_PAGE = 12;

export default function InlineJobBoard() {
  const [region, setRegion] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let jobs = [...REGIONAL_JOBS];
    if (region !== "All") jobs = jobs.filter(j => j.region === region);
    if (search) { const q = search.toLowerCase(); jobs = jobs.filter(j => j.company.toLowerCase().includes(q) || j.position.toLowerCase().includes(q) || j.city.toLowerCase().includes(q)); }
    return jobs;
  }, [region, search]);

  const totalPages = Math.ceil(filtered.length / PER_PAGE) || 1;
  const displayed = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h3 className="font-semibold text-lg">Finance Job Board</h3>
        <Link href="/campus" className="text-xs text-primary font-medium hover:underline">Open Full Board →</Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <input type="text" placeholder="Search company or role..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="text-xs border border-border rounded-lg px-3 py-2 bg-white flex-1 min-w-[180px] focus:outline-none focus:ring-2 focus:ring-primary/20" />
        <div className="flex gap-1 flex-wrap">
          {REGIONS.map(r => (
            <button key={r} onClick={() => { setRegion(r); setPage(1); }}
              className={cn("text-[10px] px-2.5 py-1.5 rounded-full font-medium transition-colors", region === r ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent")}>{r === "All" ? "🌍 All" : r}</button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {displayed.map(j => (
          <div key={j.id} className="bg-white border border-border rounded-xl p-4 hover:border-primary/30 transition-colors flex items-center justify-between gap-4 flex-wrap">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-foreground">{j.company}</span>
                <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",
                  j.industry === "Investment Banking" ? "bg-blue-50 text-blue-600" : j.industry === "Private Equity" ? "bg-purple-50 text-purple-600" : "bg-gray-50 text-gray-600")}>{j.industry}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{j.position} · {j.city} · {j.seniority}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] text-muted-foreground">{j.deadline}</span>
              <a href={j.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] bg-primary/10 text-primary px-3 py-1.5 rounded-full font-medium hover:bg-primary/20 transition-colors">Apply</a>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && <div className="text-center py-12 text-muted-foreground text-sm">No jobs match your filters.</div>}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
            const p = page <= 3 ? i + 1 : page >= totalPages - 2 ? totalPages - 4 + i : page - 2 + i;
            if (p < 1 || p > totalPages) return null;
            return <button key={p} onClick={() => setPage(p)} className={cn("w-7 h-7 rounded-lg text-xs font-medium transition-colors", page === p ? "bg-primary text-white" : "hover:bg-accent")}>{p}</button>;
          })}
        </div>
      )}
    </div>
  );
}

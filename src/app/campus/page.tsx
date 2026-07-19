"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import {
  BANK_CAREERS, RECRUITING_PLATFORMS,
  buildLinkedInSearch, buildIndeedSearch, buildEFCSearch,
  LAST_REVIEWED, TOTAL_SOURCES,
} from "@/lib/careerSources";
import { cn } from "@/lib/utils";
import { ExternalLinkIcon, ChevronDownIcon } from "@/components/icons";

const REGIONS = ["All", "Global", "North America", "Europe", "Asia", "Asia-Pacific"];

export default function CampusPage() {
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("All");
  const [expandedBanks, setExpandedBanks] = useState(true);
  const [expandedPlatforms, setExpandedPlatforms] = useState(true);

  const filteredBanks = BANK_CAREERS.filter((b) => {
    if (regionFilter !== "All" && b.region !== regionFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!b.name.toLowerCase().includes(s) && !b.description.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const filteredPlatforms = RECRUITING_PLATFORMS.filter((p) => {
    if (search) {
      const s = search.toLowerCase();
      if (!p.name.toLowerCase().includes(s) && !p.description.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <Header navItems={navItems} />

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
        {/* Header */}
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href="/app/resources?tab=jobs" className="text-xs text-primary hover:underline">← Resources</Link>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Career Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {TOTAL_SOURCES} verified bank career pages and recruiting platforms — last reviewed {LAST_REVIEWED}
          </p>
        </div>

        {/* External Search */}
        <div className="bg-primary/5 border border-primary/10 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">🔎 Search Current Openings</h2>
          <p className="text-xs text-muted-foreground">
            Search live listings on major recruiting platforms. Results open in a new tab with real, current postings.
          </p>
          <div className="flex gap-2 flex-wrap">
            <input
              type="text"
              placeholder="Role, company, or location…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-[200px] text-sm border border-border rounded-lg px-3 py-2.5 bg-white focus:outline-none focus:border-primary/50"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <a href={buildLinkedInSearch(search || "Investment Banking Analyst")} target="_blank" rel="noopener noreferrer"
              className="text-xs bg-primary text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity">
              🔗 LinkedIn Jobs
            </a>
            <a href={buildIndeedSearch(search || "Investment Banking Analyst")} target="_blank" rel="noopener noreferrer"
              className="text-xs border border-border bg-white px-4 py-2 rounded-lg font-medium hover:bg-accent transition-colors">
              Indeed
            </a>
            <a href={buildEFCSearch(search || "investment banking")} target="_blank" rel="noopener noreferrer"
              className="text-xs border border-border bg-white px-4 py-2 rounded-lg font-medium hover:bg-accent transition-colors">
              eFinancialCareers
            </a>
          </div>
        </div>

        {/* Region filter chips */}
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map((r) => (
            <button
              key={r}
              onClick={() => setRegionFilter(r)}
              className={cn(
                "text-[11px] px-3 py-1.5 rounded-full font-medium transition-colors border",
                regionFilter === r
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-muted-foreground border-border hover:border-primary/30"
              )}
            >
              {r === "All" ? "🌍 All Regions" : r}
            </button>
          ))}
        </div>

        {/* Bank Career Pages */}
        <div className="border border-border rounded-xl overflow-hidden">
          <button
            onClick={() => setExpandedBanks(!expandedBanks)}
            className="w-full flex items-center gap-2 px-4 py-3 bg-muted/20 hover:bg-muted/40 transition-colors text-left"
          >
            <ChevronDownIcon size={14} className={cn("text-muted-foreground transition-transform shrink-0", !expandedBanks && "-rotate-90")} />
            <span className="text-sm font-semibold text-foreground">Bank Career Pages</span>
            <span className="text-xs text-muted-foreground ml-auto">{filteredBanks.length} banks</span>
          </button>
          {expandedBanks && (
            <div className="divide-y divide-border">
              {filteredBanks.map((b, i) => (
                <a
                  key={i}
                  href={b.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 px-4 py-3 hover:bg-accent/20 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{b.name}</span>
                      <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">{b.region}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{b.description}</p>
                  </div>
                  <ExternalLinkIcon size={14} className="text-muted-foreground/30 group-hover:text-primary shrink-0 mt-0.5" />
                </a>
              ))}
              {filteredBanks.length === 0 && (
                <div className="px-4 py-6 text-center text-xs text-muted-foreground">No banks match your filters.</div>
              )}
            </div>
          )}
        </div>

        {/* Platforms & Resources */}
        <div className="border border-border rounded-xl overflow-hidden">
          <button
            onClick={() => setExpandedPlatforms(!expandedPlatforms)}
            className="w-full flex items-center gap-2 px-4 py-3 bg-muted/20 hover:bg-muted/40 transition-colors text-left"
          >
            <ChevronDownIcon size={14} className={cn("text-muted-foreground transition-transform shrink-0", !expandedPlatforms && "-rotate-90")} />
            <span className="text-sm font-semibold text-foreground">Recruiting Platforms & Resources</span>
            <span className="text-xs text-muted-foreground ml-auto">{filteredPlatforms.length} platforms</span>
          </button>
          {expandedPlatforms && (
            <div className="divide-y divide-border">
              {filteredPlatforms.map((p, i) => (
                <a
                  key={i}
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 px-4 py-3 hover:bg-accent/20 transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{p.name}</span>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium",
                        p.category === "Platform" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-700")}>
                        {p.category}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{p.description}</p>
                  </div>
                  <ExternalLinkIcon size={14} className="text-muted-foreground/30 group-hover:text-primary shrink-0 mt-0.5" />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Recruiting cycle note */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 leading-relaxed">
          <strong>Recruiting timelines:</strong> Bulge bracket summer analyst applications typically open <strong>February–April</strong> for the following summer. Boutique and middle-market banks recruit on a rolling basis. Check each bank&apos;s careers page directly for current openings — deadlines change yearly. Networking (coffee chats, alumni outreach) remains the primary path to interviews at most firms.
        </div>
      </main>

      <Footer />
    </div>
  );
}

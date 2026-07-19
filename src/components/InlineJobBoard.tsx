"use client";

import { useState } from "react";
import Link from "next/link";
import { BANK_CAREERS, RECRUITING_PLATFORMS, buildLinkedInSearch, buildIndeedSearch, LAST_REVIEWED, TOTAL_SOURCES } from "@/lib/careerSources";
import { cn } from "@/lib/utils";
import { ExternalLinkIcon, ChevronDownIcon } from "@/components/icons";

export default function InlineJobBoard() {
  const [search, setSearch] = useState("");
  const [expandedBank, setExpandedBank] = useState(true);
  const [expandedPlatform, setExpandedPlatform] = useState(true);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-lg">Finance Career Sources</h3>
        <p className="text-sm text-muted-foreground">
          {TOTAL_SOURCES} verified sources — last reviewed {LAST_REVIEWED}
        </p>
      </div>

      {/* External search */}
      <div className="bg-primary/5 border border-primary/10 rounded-xl p-4">
        <p className="text-xs font-medium text-foreground mb-2.5">🔎 Search for current openings</p>
        <div className="flex gap-2 flex-wrap">
          <input
            type="text"
            placeholder="e.g. Analyst, M&A, London…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[180px] text-xs border border-border rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-primary/50"
          />
          <a
            href={buildLinkedInSearch(search || "Investment Banking Analyst")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs bg-primary text-white px-3 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Search LinkedIn
          </a>
          <a
            href={buildIndeedSearch(search || "Investment Banking Analyst")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs border border-border bg-white px-3 py-2 rounded-lg font-medium hover:bg-accent transition-colors whitespace-nowrap"
          >
            Search Indeed
          </a>
        </div>
      </div>

      {/* Bank Careers */}
      <div className="border border-border rounded-lg overflow-hidden">
        <button
          onClick={() => setExpandedBank(!expandedBank)}
          className="w-full flex items-center gap-2 px-3 py-2 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
        >
          <ChevronDownIcon size={12} className={cn("text-muted-foreground transition-transform shrink-0", !expandedBank && "-rotate-90")} />
          <span className="text-xs font-semibold text-foreground">Bank Career Pages</span>
          <span className="text-[10px] text-muted-foreground ml-auto">{BANK_CAREERS.length}</span>
        </button>
        {expandedBank && (
          <div className="divide-y divide-border">
            {BANK_CAREERS.map((b, i) => (
              <a
                key={i}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 px-3 py-2.5 hover:bg-accent/20 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">{b.name}</span>
                    <span className="text-[9px] text-muted-foreground">{b.region}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{b.description}</p>
                </div>
                <ExternalLinkIcon size={13} className="text-muted-foreground/40 group-hover:text-primary shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Recruiting Platforms */}
      <div className="border border-border rounded-lg overflow-hidden">
        <button
          onClick={() => setExpandedPlatform(!expandedPlatform)}
          className="w-full flex items-center gap-2 px-3 py-2 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
        >
          <ChevronDownIcon size={12} className={cn("text-muted-foreground transition-transform shrink-0", !expandedPlatform && "-rotate-90")} />
          <span className="text-xs font-semibold text-foreground">Platforms & Resources</span>
          <span className="text-[10px] text-muted-foreground ml-auto">{RECRUITING_PLATFORMS.length}</span>
        </button>
        {expandedPlatform && (
          <div className="divide-y divide-border">
            {RECRUITING_PLATFORMS.map((p, i) => (
              <a
                key={i}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 px-3 py-2.5 hover:bg-accent/20 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">{p.name}</span>
                    <span className="text-[9px] text-muted-foreground">{p.category}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{p.description}</p>
                </div>
                <ExternalLinkIcon size={13} className="text-muted-foreground/40 group-hover:text-primary shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        )}
      </div>

      <div className="text-center">
        <Link href="/campus" className="text-xs text-primary font-medium hover:underline">
          Open Full Career Hub →
        </Link>
      </div>
    </div>
  );
}

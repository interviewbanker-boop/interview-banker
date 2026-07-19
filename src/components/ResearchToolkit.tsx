"use client";

import { useState, useMemo } from "react";
import { TOOLKIT_ENTRIES, TOOLKIT_CATEGORIES, ACCESS_TYPES } from "@/lib/researchToolkit";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, ExternalLinkIcon } from "@/components/icons";

const ACCESS_STYLES: Record<string, { dot: string; badge: string }> = {
  Free:     { dot: "bg-emerald-400", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  Paid:     { dot: "bg-rose-400",    badge: "bg-rose-50 text-rose-700 border-rose-200" },
  Freemium: { dot: "bg-amber-400",   badge: "bg-amber-50 text-amber-700 border-amber-200" },
  "Free/Paid": { dot: "bg-sky-400", badge: "bg-sky-50 text-sky-700 border-sky-200" },
};

export default function ResearchToolkit() {
  const [search, setSearch] = useState("");
  const [accessFilter, setAccessFilter] = useState("All");
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    return TOOLKIT_ENTRIES.filter((e) => {
      if (accessFilter !== "All" && e.access !== accessFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        if (!e.name.toLowerCase().includes(s) && !e.description.toLowerCase().includes(s)) return false;
      }
      return true;
    });
  }, [search, accessFilter]);

  const groupedByCategory = useMemo(() => {
    const groups: Record<string, typeof filtered> = {};
    for (const e of filtered) groups[e.category] = [...(groups[e.category] || []), e];
    return groups;
  }, [filtered]);

  const toggleCategory = (cat: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  };

  const categoryTotals = useMemo(() => {
    const c: Record<string, number> = {};
    for (const e of TOOLKIT_ENTRIES) c[e.category] = (c[e.category] || 0) + 1;
    return c;
  }, []);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <span className="text-lg">🔍</span>
        </div>
        <div>
          <h3 className="font-semibold text-lg text-foreground">Research Toolkit</h3>
          <p className="text-xs text-muted-foreground">
            {TOOLKIT_ENTRIES.length} curated tools & data sources across {TOOLKIT_CATEGORIES.length} categories
          </p>
        </div>
      </div>

      {/* Search + Filter bar */}
      <div className="flex flex-col sm:flex-row gap-2.5 bg-white border border-border rounded-xl p-3 shadow-sm">
        <div className="flex-1 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 text-xs">🔎</span>
          <input
            type="text"
            placeholder="Search by name or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full text-xs border-0 bg-transparent pl-7 pr-3 py-2 focus:outline-none placeholder:text-muted-foreground/40"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {ACCESS_TYPES.map((a) => (
            <button
              key={a}
              onClick={() => setAccessFilter(a)}
              className={cn(
                "text-[10px] font-medium px-2.5 py-1.5 rounded-lg transition-all border",
                accessFilter === a
                  ? "bg-primary text-white border-primary shadow-sm"
                  : "bg-white text-muted-foreground border-border hover:border-primary/30 hover:text-foreground"
              )}
            >
              {a === "All" ? "All" : a}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      {search && (
        <p className="text-xs text-muted-foreground">
          Showing {filtered.length} of {TOOLKIT_ENTRIES.length} entries
        </p>
      )}

      {/* Categories */}
      <div className="space-y-3 max-h-[62vh] overflow-y-auto pr-1">
        {TOOLKIT_CATEGORIES.map((cat) => {
          const entries = groupedByCategory[cat];
          const total = categoryTotals[cat] || 0;
          const isExpanded = expandedCategories.has(cat);

          return (
            <div
              key={cat}
              className={cn(
                "bg-white border rounded-xl overflow-hidden transition-[box-shadow,border-color] duration-200",
                isExpanded ? "border-primary/20 shadow-sm" : "border-border hover:border-primary/15"
              )}
            >
              <button
                onClick={() => toggleCategory(cat)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
              >
                <ChevronDownIcon
                  size={14}
                  className={cn(
                    "text-muted-foreground transition-transform duration-200 shrink-0",
                    !isExpanded && "-rotate-90"
                  )}
                />
                <span className="text-sm font-semibold text-foreground">{cat}</span>
                <span className={cn(
                  "text-[10px] font-medium px-2 py-0.5 rounded-full ml-auto",
                  entries && entries.length > 0
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                )}>
                  {entries ? entries.length : 0}/{total}
                </span>
              </button>

              {isExpanded && entries && entries.length > 0 && (
                <div className="border-t border-border">
                  {entries.map((e, i) => (
                    <a
                      key={i}
                      href={e.link || "#"}
                      target={e.link ? "_blank" : undefined}
                      rel={e.link ? "noopener noreferrer" : undefined}
                      className={cn(
                        "flex items-start gap-3 px-4 py-3 hover:bg-primary/[0.03] transition-colors group",
                        i < entries.length - 1 && "border-b border-border/50"
                      )}
                    >
                      {/* Access dot */}
                      <div className="mt-1.5 shrink-0">
                        <div className={cn("w-2 h-2 rounded-full", ACCESS_STYLES[e.access]?.dot || "bg-slate-300")} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                            {e.name}
                          </span>
                          <span className={cn(
                            "text-[9px] font-medium px-1.5 py-0.5 rounded-full border shrink-0",
                            ACCESS_STYLES[e.access]?.badge || "bg-slate-50 text-slate-600 border-slate-200"
                          )}>
                            {e.access}
                          </span>
                        </div>
                        {e.description && (
                          <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                            {e.description}
                          </p>
                        )}
                      </div>

                      {e.link && (
                        <span className="shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <ExternalLinkIcon size={14} className="text-primary" />
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              )}

              {isExpanded && (!entries || entries.length === 0) && (
                <div className="px-4 py-6 text-center text-xs text-muted-foreground border-t border-border">
                  No entries match your current filters.
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && TOOLKIT_CATEGORIES.every(c => !groupedByCategory[c]?.length) && (
          <div className="text-center py-16 bg-white border border-border rounded-xl">
            <div className="text-3xl mb-3">🔍</div>
            <p className="text-sm font-medium text-foreground mb-1">No results found</p>
            <p className="text-xs text-muted-foreground">Try adjusting your search or access type filter.</p>
          </div>
        )}
      </div>
    </div>
  );
}

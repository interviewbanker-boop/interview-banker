"use client";

import { useState, useEffect, useCallback } from "react";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { CV_TEMPLATES, CV_CATEGORIES, CV_TEMPLATES_BY_ID } from "@/lib/cvTemplates";
import type { CvCategory } from "@/lib/cvTemplates";
import { cn } from "@/lib/utils";

// ── Category accent colours ──────────────────────────────────

const CATEGORY_COLORS: Record<CvCategory, { bg: string; text: string; bar: string }> = {
  Traditional: { bg: "bg-amber-50", text: "text-amber-700", bar: "bg-amber-400" },
  Modern: { bg: "bg-sky-50", text: "text-sky-700", bar: "bg-sky-400" },
  Creative: { bg: "bg-purple-50", text: "text-purple-700", bar: "bg-purple-400" },
  Academic: { bg: "bg-emerald-50", text: "text-emerald-700", bar: "bg-emerald-400" },
  Functional: { bg: "bg-slate-100", text: "text-slate-700", bar: "bg-slate-400" },
  Samples: { bg: "bg-rose-50", text: "text-rose-700", bar: "bg-rose-400" },
};

// ── Component ────────────────────────────────────────────────

export default function CvTemplateBrowser() {
  const { getIdToken } = useFirebaseAuth();

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CvCategory | "All">("All");
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // ── Get auth token ─────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function loadToken() {
      try {
        const t = await getIdToken();
        if (!cancelled && t) setAuthToken(t);
      } catch { /* auth not ready */ }
    }
    loadToken();
    return () => { cancelled = true; };
  }, [getIdToken]);

  // ── Auth headers ───────────────────────────────────────────
  const authHeaders = useCallback((): Record<string, string> => {
    if (!authToken) return {};
    return { Authorization: `Bearer ${authToken}` };
  }, [authToken]);

  // ── Filter templates ───────────────────────────────────────
  const filtered = CV_TEMPLATES.filter((t) => {
    if (activeCategory !== "All" && t.category !== activeCategory) return false;
    if (search) {
      const s = search.toLowerCase();
      if (!t.title.toLowerCase().includes(s) && !t.category.toLowerCase().includes(s)) return false;
    }
    return true;
  });

  const categoryCounts = CV_TEMPLATES.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // ── Download handler ───────────────────────────────────────
  const handleDownload = useCallback(
    async (templateId: string) => {
      if (!authToken) return;
      const tpl = CV_TEMPLATES_BY_ID.get(templateId);
      if (!tpl) return;

      setDownloadingId(templateId);
      try {
        const res = await fetch(`/api/cv-templates/${encodeURIComponent(templateId)}/file`, {
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error("Download failed");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = tpl.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch {
        // silently fail
      } finally {
        setDownloadingId(null);
      }
    },
    [authToken, authHeaders]
  );

  // ── Preview handler ────────────────────────────────────────
  const handlePreview = useCallback(
    async (templateId: string) => {
      if (!authToken) return;

      if (previewId === templateId) {
        // Close preview
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewId(null);
        setPreviewUrl(null);
        return;
      }

      // Close previous preview
      if (previewUrl) URL.revokeObjectURL(previewUrl);

      setPreviewId(templateId);
      setPreviewUrl(null);
      setPreviewLoading(true);

      try {
        const res = await fetch(`/api/cv-templates/${encodeURIComponent(templateId)}/file`, {
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error("Preview failed");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      } catch {
        setPreviewId(null);
        setPreviewUrl(null);
      } finally {
        setPreviewLoading(false);
      }
    },
    [authToken, authHeaders, previewId, previewUrl]
  );

  // ── Cleanup preview blob on unmount ────────────────────────
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Close preview on Escape ────────────────────────────────
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && previewId) {
        handlePreview(previewId);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [previewId, handlePreview]);

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h3 className="font-semibold text-lg">CV Template Library</h3>
        <p className="text-sm text-muted-foreground">
          {CV_TEMPLATES.length} professionally designed resume templates — browse, preview, and download
        </p>
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search templates by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-0 border border-border rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
        />
        <div className="flex flex-wrap gap-1.5 items-center">
          <button
            onClick={() => setActiveCategory("All")}
            className={cn(
              "text-xs px-3 py-1.5 rounded-full font-medium transition-colors border",
              activeCategory === "All"
                ? "bg-primary text-white border-primary"
                : "bg-white text-muted-foreground border-border hover:border-primary/30"
            )}
          >
            All ({CV_TEMPLATES.length})
          </button>
          {CV_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat === activeCategory ? "All" : cat)}
              className={cn(
                "text-xs px-3 py-1.5 rounded-full font-medium transition-colors border",
                activeCategory === cat
                  ? `${CATEGORY_COLORS[cat].bg} ${CATEGORY_COLORS[cat].text} border-current/30`
                  : "bg-white text-muted-foreground border-border hover:border-primary/30"
              )}
            >
              {cat} ({categoryCounts[cat] || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <p className="text-xs text-muted-foreground">
        {filtered.length} template{filtered.length !== 1 ? "s" : ""} found
      </p>

      {/* Template grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {filtered.map((tpl) => {
          const colors = CATEGORY_COLORS[tpl.category];
          const isPreviewOpen = previewId === tpl.id;
          const isDownloading = downloadingId === tpl.id;

          return (
            <div
              key={tpl.id}
              className={cn(
                "bg-white border rounded-xl overflow-hidden transition-[box-shadow,border-color] duration-200 group",
                isPreviewOpen ? "border-primary ring-1 ring-primary/20 shadow-md" : "border-border hover:border-primary/20 hover:shadow-sm"
              )}
            >
              {/* Card preview bar — styled like a mini resume header */}
              <div className={cn("h-2", colors.bar)} />

              <div className="p-3">
                <p
                  className="text-xs font-semibold text-foreground leading-tight line-clamp-2 mb-1.5"
                  title={tpl.title}
                >
                  {tpl.title}
                </p>
                <span
                  className={cn(
                    "text-[9px] font-medium px-1.5 py-0.5 rounded-full",
                    colors.bg,
                    colors.text
                  )}
                >
                  {tpl.category}
                </span>
                <span className="text-[9px] text-muted-foreground ml-1.5">
                  {tpl.sizeFormatted}
                </span>
              </div>

              {/* Actions */}
              <div className="flex border-t border-border divide-x divide-border">
                <button
                  onClick={() => handlePreview(tpl.id)}
                  className="flex-1 text-[10px] font-medium text-muted-foreground hover:text-primary hover:bg-accent/50 py-2 transition-colors"
                >
                  {isPreviewOpen ? "Close" : "Preview"}
                </button>
                <button
                  onClick={() => handleDownload(tpl.id)}
                  disabled={isDownloading}
                  className="flex-1 text-[10px] font-medium text-muted-foreground hover:text-primary hover:bg-accent/50 py-2 transition-colors disabled:opacity-50"
                >
                  {isDownloading ? "…" : "Download"}
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground text-sm bg-white border border-border rounded-xl">
            No templates match your search.
          </div>
        )}
      </div>

      {/* ── Preview modal ───────────────────────────────────── */}
      {previewId && (() => {
        const tpl = CV_TEMPLATES_BY_ID.get(previewId);
        if (!tpl) return null;
        const colors = CATEGORY_COLORS[tpl.category];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
              {/* Modal header */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
                <div className={cn("w-3 h-3 rounded-full", colors.bar)} />
                <h4 className="font-semibold text-sm flex-1">{tpl.title}</h4>
                <span className={cn("text-[10px] px-2 py-0.5 rounded-full", colors.bg, colors.text)}>{tpl.category}</span>
                <span className="text-[10px] text-muted-foreground">{tpl.sizeFormatted}</span>
                <button
                  onClick={() => handlePreview(tpl.id)}
                  className="ml-2 text-muted-foreground hover:text-foreground text-lg leading-none p-1"
                  aria-label="Close preview"
                >
                  ×
                </button>
              </div>

              {/* Modal body — PDF preview via iframe with blob URL */}
              <div className="flex-1 min-h-0 bg-slate-100 relative">
                {previewLoading && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-8 h-8 border-[3px] border-muted border-t-primary rounded-full animate-spin" />
                  </div>
                )}
                {previewUrl && (
                  <iframe
                    src={previewUrl}
                    className="w-full h-full border-0"
                    title={`Preview: ${tpl.title}`}
                  />
                )}
              </div>

              {/* Modal footer */}
              <div className="flex items-center gap-2 px-4 py-2.5 border-t border-border shrink-0">
                <span className="text-[10px] text-muted-foreground flex-1">
                  {tpl.fileName}
                </span>
                <button
                  onClick={() => handlePreview(tpl.id)}
                  className="text-xs px-3 py-1.5 border border-border rounded-lg hover:bg-accent transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleDownload(tpl.id);
                    handlePreview(tpl.id);
                  }}
                  className="text-xs px-3 py-1.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium"
                >
                  Download
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

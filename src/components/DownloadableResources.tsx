"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { hydrateEntitlement } from "@/lib/entitlement-hydration";
import { cn } from "@/lib/utils";
import { DownloadIcon, ChevronDownIcon } from "@/components/icons";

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

const TYPE_COLORS: Record<string, string> = {
  Word: "bg-blue-50 text-blue-700",
  Excel: "bg-emerald-50 text-emerald-700",
  PDF: "bg-red-50 text-red-700",
};

const TYPE_ICONS: Record<string, string> = {
  Word: "W",
  Excel: "X",
  PDF: "P",
};

export default function DownloadableResources() {
  const { getIdToken } = useFirebaseAuth();

  const [modules, setModules] = useState<ModuleGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsUpgrade, setNeedsUpgrade] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [downloadingPath, setDownloadingPath] = useState<string | null>(null);

  // Auth token
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const t = await getIdToken();
        if (!cancelled && t) setAuthToken(t);
      } catch { /* not signed in */ }
    }
    load();
    return () => { cancelled = true; };
  }, [getIdToken]);

  // Fetch file listing
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    async function fetchFiles() {
      try {
        const res = await fetch("/api/resources/downloads", {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 402) {
          if (!cancelled) { setNeedsUpgrade(true); setLoading(false); }
          return;
        }
        if (!res.ok) throw new Error("Failed to load");
        const data = await res.json();
        if (!cancelled) {
          setModules(data.modules || []);
          setExpandedModules(new Set((data.modules || []).map((m: ModuleGroup) => m.moduleName)));
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError("Could not load downloadable resources.");
          setLoading(false);
        }
      }
    }
    fetchFiles();
    return () => { cancelled = true; };
  }, [authToken]);

  // Download handler
  const handleDownload = useCallback(
    async (filePath: string) => {
      if (!authToken) return;
      setDownloadingPath(filePath);
      try {
        const res = await fetch(
          `/api/resources/downloads/${encodeURI(filePath).replace(/%2F/g, "/")}`,
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        if (!res.ok) throw new Error("Download failed");
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filePath.split("/").pop() || "download";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch {
        // silently fail
      } finally {
        setDownloadingPath(null);
      }
    },
    [authToken]
  );

  const toggleModule = (name: string) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  // Filter by search
  const filteredModules = modules
    .map((m) => ({
      ...m,
      files: m.files.filter(
        (f) =>
          !search ||
          f.name.toLowerCase().includes(search.toLowerCase())
      ),
    }))
    .filter((m) => m.files.length > 0);

  const totalVisible = filteredModules.reduce((s, m) => s + m.files.length, 0);
  const totalAll = modules.reduce((s, m) => s + m.files.length, 0);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-muted border-t-primary rounded-full animate-spin" />
          <span className="text-sm text-muted-foreground">Loading resources…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-border p-6">
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (needsUpgrade) {
    return (
      <div className="bg-white rounded-xl border border-border p-6 text-center space-y-3">
        <div className="text-2xl">🔒</div>
        <h4 className="font-semibold text-sm">Pro Feature</h4>
        <p className="text-xs text-muted-foreground max-w-xs mx-auto">
          Downloadable resources are available on the Pro and Premium plans. Upgrade to access 127 files across 7 modules.
        </p>
        <div className="flex items-center justify-center gap-2">
          <Link
            href="/app/subscription"
            className="inline-block text-xs bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors"
          >
            Upgrade to Pro
          </Link>
          <button
            onClick={async () => {
              // Post-checkout fallback: the server reads webhook-synced
              // Firestore state; if the user JUST paid, re-check without
              // requiring a reload. (Webhook may lag checkout by seconds.)
              setLoading(true);
              setNeedsUpgrade(false);
              await hydrateEntitlement(getIdToken);
              const t = await getIdToken().catch(() => null);
              if (t) setAuthToken(null); // reset triggers re-fetch effect
              setTimeout(() => setAuthToken(t), 50);
            }}
            className="inline-block text-xs border border-border px-4 py-2 rounded-lg font-medium hover:bg-accent transition-colors"
          >
            Just upgraded? Refresh status
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-border p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h4 className="font-semibold text-sm">Downloadable Resources</h4>
          <p className="text-xs text-muted-foreground">
            {totalAll} rebranded files across {modules.length} modules — clean Interview Banker branding
          </p>
        </div>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search files by name…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full text-xs border border-border rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-primary/50"
      />

      {/* Results summary */}
      {search && (
        <p className="text-xs text-muted-foreground">
          {totalVisible} of {totalAll} files match
        </p>
      )}

      {/* Module groups */}
      <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
        {filteredModules.map((mod) => (
          <div key={mod.moduleName} className="border border-border rounded-lg overflow-hidden">
            {/* Module header — clickable to expand/collapse */}
            <button
              onClick={() => toggleModule(mod.moduleName)}
              className="w-full flex items-center gap-2 px-3 py-2 bg-muted/30 hover:bg-muted/50 transition-colors text-left"
            >
              <ChevronDownIcon
                size={12}
                className={cn(
                  "text-muted-foreground transition-transform shrink-0",
                  !expandedModules.has(mod.moduleName) && "-rotate-90"
                )}
              />
              <span className="text-xs font-semibold text-foreground">{mod.moduleName}</span>
              <span className="text-[10px] text-muted-foreground ml-auto">
                {mod.files.length} file{mod.files.length !== 1 ? "s" : ""}
              </span>
            </button>

            {/* File list */}
            {expandedModules.has(mod.moduleName) && (
              <div className="divide-y divide-border">
                {mod.files.map((file) => (
                  <div
                    key={file.path}
                    className="flex items-center gap-2.5 px-3 py-2 hover:bg-accent/30 transition-colors"
                  >
                    {/* Type badge */}
                    <span
                      className={cn(
                        "text-[9px] font-bold w-5 h-5 rounded flex items-center justify-center shrink-0",
                        TYPE_COLORS[file.type] || "bg-slate-100 text-slate-600"
                      )}
                    >
                      {TYPE_ICONS[file.type] || "?"}
                    </span>

                    {/* Name + metadata */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-foreground truncate" title={file.name}>
                        {file.name}
                      </p>
                      <div className="flex items-center gap-2 text-[9px] text-muted-foreground">
                        <span>{file.type}</span>
                        <span>{file.sizeFormatted}</span>
                      </div>
                    </div>

                    {/* Download button */}
                    <button
                      onClick={() => handleDownload(file.path)}
                      disabled={downloadingPath === file.path}
                      className="shrink-0 text-primary hover:bg-primary/10 rounded-lg p-1.5 transition-colors disabled:opacity-50"
                      title={`Download ${file.name}`}
                    >
                      {downloadingPath === file.path ? (
                        <div className="w-3.5 h-3.5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                      ) : (
                        <DownloadIcon size={14} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {filteredModules.length === 0 && (
          <p className="text-center text-xs text-muted-foreground py-6">
            No files match your search.
          </p>
        )}
      </div>
    </div>
  );
}

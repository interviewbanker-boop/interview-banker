"use client";
/* eslint-disable react-hooks/set-state-in-effect -- intentional mount-gated / client-only
   state loads (hydration-safe pattern): server + first client paint render neutral defaults,
   real values (localStorage/date) are set after mount. */

import { useState, useEffect } from "react";
import Link from "next/link";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { getEffectivePlan, checkQuota, type PlanTier } from "@/lib/plans";
import { SparklesIcon, ArrowRightIcon } from "@/components/icons";

// ── Helper: pull real usage/activity data from localStorage ──
// Single usage metric since the Mock Interview removal: AI Assistant voice
// minutes (`v` in ib_usage_history; retired `m`/`i` keys are ignored).
function getUsageData(range: "week" | "month"): { voice: number[] } {
  try {
    const raw = localStorage.getItem("ib_usage_history");
    if (raw) {
      const d = JSON.parse(raw);
      const days = (d.daily || []) as { date?: string; v?: number }[];
      if (range === "week") {
        return { voice: days.slice(-7).map((x) => x?.v || 0) };
      }
      // Month view: bucket this month's daily entries into 4 week slots
      const now = new Date();
      const buckets = [0, 0, 0, 0];
      for (const x of days) {
        if (!x?.date) continue;
        const d2 = new Date(x.date);
        if (d2.getFullYear() !== now.getFullYear() || d2.getMonth() !== now.getMonth()) continue;
        buckets[Math.min(3, Math.floor((d2.getDate() - 1) / 7))] += x.v || 0;
      }
      return { voice: buckets };
    }
  } catch {}
  return { voice: range === "week" ? [0,0,0,0,0,0,0] : [0,0,0,0] };
}

function getActivityData(range: "week" | "month"): { interviews: number[]; quizzes: number[]; exams: number[] } {
  try {
    const raw = localStorage.getItem("ib_activity_history");
    if (raw) {
      const d = JSON.parse(raw);
      if (range === "week") {
        const days = d.daily || [];
        return {
          interviews: days.slice(-7).map((x:{iv?:number})=>x?.iv||0),
          quizzes: days.slice(-7).map((x:{qz?:number})=>x?.qz||0),
          exams: days.slice(-7).map((x:{ex?:number})=>x?.ex||0),
        };
      }
      const weeks = d.weekly || [];
      return {
        interviews: weeks.slice(-4).map((x:{iv?:number})=>x?.iv||0),
        quizzes: weeks.slice(-4).map((x:{qz?:number})=>x?.qz||0),
        exams: weeks.slice(-4).map((x:{ex?:number})=>x?.ex||0),
      };
    }
  } catch {}
  return range === "week"
    ? { interviews:[2,5,1,4,3,0,1], quizzes:[1,0,2,1,3,2,0], exams:[0,1,0,0,2,1,0] }
    : { interviews:[12,15,10,18], quizzes:[6,8,5,9], exams:[2,3,1,4] };
}

// ── Real date helpers ──────────────────────────────────────
function getWeekDateRange(): { labels: string[]; title: string } {
  const now = new Date();
  const day = now.getDay(); // 0=Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day === 0 ? 6 : day - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    labels.push(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i] + " " + d.getDate());
  }
  return { labels, title: `Mon, ${fmt(monday)} – Sun, ${fmt(sunday)}` };
}

function getMonthTitle(): { labels: string[]; title: string } {
  const now = new Date();
  const title = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const labels: string[] = [];
  // Generate labels with the start date of each week
  for (let w = 0; w < 4; w++) {
    const startDay = w * 7 + 1;
    const d = new Date(now.getFullYear(), now.getMonth(), startDay);
    labels.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
  }
  return { labels, title };
}

// ── Usage Chart (voice minutes, real dates, monthly summary) ──
function UsageChart() {
  const [range, setRange] = useState<"week" | "month">("week");
  const [showCalendar, setShowCalendar] = useState(false);
  // Mount gate: this chart reads localStorage + new Date() at render, which differs
  // between the server and the first client paint. Render a stable skeleton until
  // mounted so hydration matches, then swap in the real chart.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return <div className="bg-white border border-border rounded-2xl p-6" style={{ minHeight: 320 }} aria-hidden />;
  const weekInfo = getWeekDateRange();
  const monthInfo = getMonthTitle();
  const labels = range === "week" ? weekInfo.labels : monthInfo.labels;
  const titleStr = range === "week" ? weekInfo.title : monthInfo.title;
  const data = getUsageData(range);
  const totals = labels.map((_, i) => data.voice[i] || 0);
  const maxTotal = Math.max(...totals, 1);
  const chartH = 140;
  const minSegmentForLabel = 18;
  const allZero = totals.every(t => t === 0);

  // Monthly summary
  const monthVoiceTotal = getUsageData("month").voice.reduce((a, b) => a + b, 0);

  return (
    <div className="bg-white border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="font-semibold text-base">Usage</h3>
          <p className="text-xs text-muted-foreground">{titleStr}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 bg-muted rounded-lg p-0.5">
            {(["week","month"] as const).map(r => (
              <button key={r} onClick={() => setRange(r)} className={`text-xs px-3 py-1.5 rounded-md font-medium capitalize transition-all duration-200 ${range === r ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{r}</button>
            ))}
          </div>
          <button onClick={() => setShowCalendar(!showCalendar)} className={`text-xs font-medium hover:underline whitespace-nowrap transition-colors ${showCalendar ? "text-primary" : "text-muted-foreground"}`}>📅 History</button>
        </div>
      </div>

      {/* Monthly summary row */}
      <div className="flex items-center gap-4 mb-4 p-3 bg-muted/20 rounded-xl">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground">This Month</span>
        </div>
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-primary" /><span className="text-xs text-muted-foreground">AI Assistant voice minutes</span><span className="text-xs font-semibold text-foreground font-mono">{monthVoiceTotal} min</span></div>
      </div>

      {/* Chart area */}
      <div className="relative" style={{ height: chartH + 50 }}>
        {/* Baseline grid */}
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" style={{ top: 18, bottom: 20 }}>
          {[0, 0.25, 0.5, 0.75, 1].map(pct => (
            <div key={pct} className="border-t border-border/50 w-full" style={{ height: 0 }} />
          ))}
        </div>

        {/* Zero state message */}
        {allZero && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-xs text-muted-foreground">No voice minutes recorded yet this {range === "week" ? "week" : "month"}</p>
          </div>
        )}

        {/* Bars */}
        <div className="relative flex items-end gap-3 justify-around h-full z-10">
          {labels.map((l, i) => {
            const voice = data.voice[i] || 0;
            const barH = maxTotal > 0 ? (voice / maxTotal) * chartH : 0;
            return (
              <div key={l} className="flex flex-col items-center gap-1 flex-1 justify-end h-full">
                <span className="text-xs font-mono font-semibold text-foreground leading-none">{voice}</span>
                <div className="w-9 flex flex-col justify-end" style={{ height: barH > 0 ? Math.max(barH, 2) : 2 }}>
                  {barH >= minSegmentForLabel && (
                    <div className="w-full bg-primary rounded-t-sm flex items-center justify-center relative" style={{ height: barH }}>
                      <span className="text-[11px] font-mono text-white font-semibold absolute inset-0 flex items-center justify-center">{voice}</span>
                    </div>
                  )}
                  {barH > 0 && barH < minSegmentForLabel && (
                    <div className="w-full bg-primary rounded-t-sm" style={{ height: barH }} />
                  )}
                  {barH <= 0 && <div className="w-full h-[2px] bg-muted/30 rounded-sm" />}
                </div>
                <span className="text-xs text-muted-foreground">{l}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Historical calendar panel */}
      {showCalendar && <CalendarHistory range={range} onClose={() => setShowCalendar(false)} />}

      <p className="text-[10px] text-muted-foreground mt-3 text-center">
        Source: your AI Assistant usage tracker · {range === "month" ? "Aggregated by week" : "Daily breakdown"} · minutes
      </p>
    </div>
  );
}

// ── Yearly Calendar Heatmap ──────────────────────────────
function CalendarHistory({ onClose }: { range: "week" | "month"; onClose: () => void }) {
  const currentYear = new Date().getFullYear();
  const years = [2020, 2021, 2022, 2023, 2024, 2025, currentYear, currentYear + 1];
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const [selectedYear, setSelectedYear] = useState(currentYear);

  // Read historical usage from localStorage (`v` = AI Assistant voice minutes)
  const usageByMonth: Record<string, number> = {};
  try {
    const raw = localStorage.getItem("ib_usage_history");
    if (raw) {
      const d = JSON.parse(raw);
      const monthly = d.monthly || [];
      for (const m of monthly) {
        if (m.key) usageByMonth[m.key] = m.v || 0;
      }
    }
  } catch {}

  function heatColor(val: number): string {
    if (val <= 0) return "bg-muted/20";
    if (val > 300) return "bg-primary";
    if (val > 150) return "bg-primary/70";
    if (val > 60) return "bg-primary/50";
    if (val > 15) return "bg-primary/30";
    return "bg-primary/15";
  }

  return (
    <div className="mt-4 border border-border rounded-xl p-4 bg-white">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold">📅 AI Usage History</span>
        <button onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground">✕ Close</button>
      </div>
      {/* Year selector */}
      <div className="flex gap-1 mb-4 flex-wrap">
        {years.map(y => (
          <button
            key={y}
            onClick={() => setSelectedYear(y)}
            className={`text-xs px-3 py-1 rounded-lg font-medium transition-colors ${selectedYear === y ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent"}`}
          >
            {y}
          </button>
        ))}
      </div>
      {/* Month grid */}
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {months.map((m, i) => {
          const key = `${selectedYear}-${String(i + 1).padStart(2, "0")}`;
          const total = usageByMonth[key] || 0;
          return (
            <div key={m} className="text-center">
              <div className={`w-full aspect-square rounded-lg ${heatColor(total)} flex items-center justify-center mb-1`}>
                <span className="text-[10px] font-bold text-foreground">{total > 0 ? total : ""}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">{m}</span>
            </div>
          );
        })}
      </div>
      {/* Legend */}
      <div className="flex items-center gap-2 mt-4 text-[10px] text-muted-foreground">
        <span>Less</span>
        <div className="w-3 h-3 rounded bg-muted/20" />
        <div className="w-3 h-3 rounded bg-primary/15" />
        <div className="w-3 h-3 rounded bg-primary/30" />
        <div className="w-3 h-3 rounded bg-primary/50" />
        <div className="w-3 h-3 rounded bg-primary/70" />
        <div className="w-3 h-3 rounded bg-primary" />
        <span>More</span>
        <span className="ml-auto">Total AI Assistant voice minutes per month</span>
      </div>
    </div>
  );
}

// ── Activity Chart (stacked bars, real dates, bigger text) ───
function ActivityChart() {
  const [range, setRange] = useState<"week" | "month">("week");
  // Mount gate (same reason as UsageChart) — avoids hydration mismatch from
  // localStorage + new Date() being read during the first render.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return <div className="bg-white border border-border rounded-2xl p-6" style={{ minHeight: 260 }} aria-hidden />;
  const weekInfo = getWeekDateRange();
  const monthInfo = getMonthTitle();
  const labels = range === "week" ? weekInfo.labels : monthInfo.labels;
  const titleStr = range === "week" ? weekInfo.title : monthInfo.title;
  const data = getActivityData(range);
  const totals = labels.map((_, i) => (data.interviews[i] || 0) + (data.quizzes[i] || 0) + (data.exams[i] || 0));
  const maxTotal = Math.max(...totals, 1);
  const chartH = 120;
  const minSegmentForLabel = 18;
  const allZero = totals.every(t => t === 0);

  return (
    <div className="bg-white border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h3 className="font-semibold text-base">Activity</h3>
          <p className="text-xs text-muted-foreground">{titleStr}</p>
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-0.5">
          {(["week","month"] as const).map(r => (
            <button key={r} onClick={() => setRange(r)} className={`text-xs px-3 py-1.5 rounded-md font-medium capitalize transition-all duration-200 ${range === r ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{r}</button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-4 mb-3 flex-wrap">
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-green-500" /><span className="text-xs text-muted-foreground">Exams</span></div>
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-purple-500" /><span className="text-xs text-muted-foreground">Quizzes</span></div>
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500" /><span className="text-xs text-muted-foreground">Interviews</span></div>
      </div>

      <div className="relative" style={{ height: chartH + 45 }}>
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" style={{ top: 16, bottom: 18 }}>
          {[0, 0.25, 0.5, 0.75, 1].map(pct => <div key={pct} className="border-t border-border/50 w-full" />)}
        </div>
        {allZero && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-xs text-muted-foreground">No activity recorded yet this {range === "week" ? "week" : "month"}</p>
          </div>
        )}
        <div className="relative flex items-end gap-3 justify-around h-full z-10">
          {labels.map((l, i) => {
            const iv = data.interviews[i] || 0; const qz = data.quizzes[i] || 0; const ex = data.exams[i] || 0;
            const total = iv + qz + ex;
            const totalH = maxTotal > 0 ? (total / maxTotal) * chartH : 0;
            const ivH = total > 0 ? (iv / total) * (totalH || 1) : 0;
            const qzH = total > 0 ? (qz / total) * (totalH || 1) : 0;
            const exH = total > 0 ? (ex / total) * (totalH || 1) : 0;
            return (
              <div key={l} className="flex flex-col items-center gap-1 flex-1 justify-end h-full">
                <span className="text-xs font-mono font-semibold text-foreground leading-none">{total}</span>
                <div className="w-9 flex flex-col justify-end" style={{ height: totalH > 0 ? Math.max(totalH, 2) : 2 }}>
                  {exH >= minSegmentForLabel && <div className="w-full bg-green-500 rounded-t-sm flex items-center justify-center relative" style={{ height: exH }}><span className="text-[11px] font-mono text-white font-semibold absolute inset-0 flex items-center justify-center">{ex}</span></div>}
                  {exH > 0 && exH < minSegmentForLabel && <div className="w-full bg-green-500 rounded-t-sm" style={{ height: exH }} />}
                  {qzH >= minSegmentForLabel && <div className="w-full bg-purple-500 flex items-center justify-center relative" style={{ height: qzH }}><span className="text-[11px] font-mono text-white font-semibold absolute inset-0 flex items-center justify-center">{qz}</span></div>}
                  {qzH > 0 && qzH < minSegmentForLabel && <div className="w-full bg-purple-500" style={{ height: qzH }} />}
                  {ivH >= minSegmentForLabel && <div className="w-full bg-blue-500 rounded-b-sm flex items-center justify-center relative" style={{ height: ivH }}><span className="text-[11px] font-mono text-white font-semibold absolute inset-0 flex items-center justify-center">{iv}</span></div>}
                  {ivH > 0 && ivH < minSegmentForLabel && <div className="w-full bg-blue-500 rounded-b-sm" style={{ height: ivH }} />}
                  {totalH <= 0 && <div className="w-full h-[2px] bg-muted/30 rounded-sm" />}
                </div>
                <span className="text-xs text-muted-foreground">{l}</span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground mt-3 text-center">Source: your activity history</p>
    </div>
  );
}

// ── Dashboard Page ─────────────────────────────────────────
export default function DashboardPage() {
  const { user: fbUser } = useFirebaseAuth();
  // Client-only state — initialized to server-safe defaults so the server render and the
  // FIRST client (hydration) render are IDENTICAL. Real values (from localStorage) are
  // swapped in only AFTER mount, which prevents the recurring hydration mismatch that
  // came from reading localStorage inside useState initializers.
  const [effectivePlan, setEffectivePlan] = useState<PlanTier>("free");
  const [stats, setStats] = useState({ interviews:0, applications:0, quizzes:0, notes:0, avgScore:0 });
  const [recentActivity, setRecentActivity] = useState<{action:string;detail:string;time:string}[]>([]);
  const [devOverride, setDevOverride] = useState<string | null>(null);
  const IS_DEV = process.env.NODE_ENV === "development";

  useEffect(() => {
    // Plan
    try { let s: PlanTier = "free"; const r = localStorage.getItem("ib_subscription"); if (r) { const d = JSON.parse(r); if (d.status === "active" || d.status === "trialing") s = d.plan; } setEffectivePlan(getEffectivePlan(s)); } catch {}
    // Dev override badge (dev mode only)
    if (IS_DEV) { try { setDevOverride(localStorage.getItem("ib_dev_plan_override")); } catch {} }
    try {
      const sessions = JSON.parse(localStorage.getItem("ib_interview_sessions") || "[]");
      const apps = JSON.parse(localStorage.getItem("ib_applications") || "[]");
      const quizResults = JSON.parse(localStorage.getItem("gank_self_test_results") || "[]");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const scored = sessions.filter((s: any) => s.aiScore);
      setStats({
        interviews: sessions.length, applications: apps.length, quizzes: quizResults.length,
        notes: parseInt(localStorage.getItem("ib_notes_count") || "0") || 0,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        avgScore: scored.length > 0 ? Math.round(scored.reduce((a: number, s: any) => a + s.aiScore, 0) / scored.length) : 0,
      });
      const a: {action:string;detail:string;time:string}[] = [];
      sessions.slice(0,3).forEach((s:{name:string;company:string;date:string}) => a.push({action:"Practice interview",detail:`${s.name} · ${s.company}`,time:s.date}));
      apps.filter((ap:{status:string})=>ap.status!=="Saved").slice(0,2).forEach((ap:{company:string;role:string;status:string;appliedDate:string}) => a.push({action:`Application ${ap.status}`,detail:`${ap.company} · ${ap.role}`,time:ap.appliedDate}));
      quizResults.slice(0,2).forEach((q:{date:string;score:number}) => a.push({action:"Finance Quiz completed",detail:`Score: ${q.score}%`,time:q.date}));
      setRecentActivity(a.slice(0,6));
    } catch {}
  }, []);

  const voiceQuota = checkQuota("voiceAgentMinutes", effectivePlan);

  return (
    <div className="space-y-6">
      {fbUser?.isGuest && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
          <div><div className="font-semibold text-blue-800 text-sm">Browsing as Guest</div><div className="text-xs text-blue-600 mt-0.5">Sign in to save progress and access all features</div></div>
          <Link href="/auth/login" className="shrink-0 bg-gradient-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">Sign In</Link>
        </div>
      )}

      <div className={`rounded-2xl p-4 flex items-center justify-between ${effectivePlan !== "free" ? "bg-primary/5 border border-primary/20" : "bg-muted/50 border border-border"}`}>
        <div className="flex items-center gap-3">
          <span className="capitalize font-semibold text-sm">{effectivePlan} Plan</span>
          <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${effectivePlan==="premium"?"bg-amber-100 text-amber-700":effectivePlan==="pro"?"bg-primary/10 text-primary":"bg-muted text-muted-foreground"}`}>{effectivePlan==="free"?"Upgrade for more":effectivePlan==="pro"?"Pro":"Premium"}</span>
          {IS_DEV && devOverride && <span className="text-[9px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Dev Override: {devOverride}</span>}
        </div>
        {effectivePlan === "free" && <Link href="/app/subscription" className="text-xs text-primary font-medium hover:underline">Upgrade →</Link>}
      </div>

      <div><h1 className="text-2xl font-bold text-foreground">Welcome back{fbUser?.isGuest?"":`, ${fbUser?.displayName?.split(" ")[0]||""}`}</h1><p className="text-sm text-muted-foreground mt-1">Your interview preparation dashboard</p></div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[{l:"Practice Sessions",v:stats.interviews,c:"text-blue-600"},{l:"Applications",v:stats.applications,c:"text-green-600"},{l:"Quizzes Taken",v:stats.quizzes,c:"text-purple-600"},{l:"Avg Score",v:stats.avgScore>0?`${stats.avgScore}%`:"—",c:stats.avgScore>=80?"text-green-600":"text-amber-600"}].map(s=>(
          <div key={s.l} className="bg-white rounded-xl border border-border p-4 hover:shadow-md transition-all duration-200"><div className="text-xs text-muted-foreground mb-1">{s.l}</div><div className={`text-2xl font-bold ${s.c}`}>{s.v}</div></div>
        ))}
      </div>

      {/* Usage quota — single metric: AI Assistant voice minutes (monthly) */}
      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">AI Assistant Voice Minutes</span><span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{voiceQuota.limit===0?"Free tier — locked":`${voiceQuota.used}/${voiceQuota.limit.toLocaleString("en-US")} mins this month`}</span></div>
          <div className="flex items-end gap-2"><span className="text-3xl font-bold">{voiceQuota.limit===0?"0":Math.max(0,voiceQuota.limit-voiceQuota.used).toLocaleString("en-US")}</span><span className="text-sm text-muted-foreground mb-0.5">{voiceQuota.limit===0?"minutes (upgrade to unlock)":"minutes remaining"}</span></div>
          {voiceQuota.limit>0&&<div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden"><div className={`h-full rounded-full transition-[width] duration-500 ease-out ${voiceQuota.used/voiceQuota.limit>0.8?"bg-red-500":"bg-primary"}`} style={{width:`${Math.min(100,(voiceQuota.used/voiceQuota.limit)*100)}%`}}/></div>}
        </div>
      </div>

      {/* Usage chart */}
      <div className="grid grid-cols-1 gap-6">
        <UsageChart />
      </div>

      {/* Activity chart */}
      <ActivityChart />

      {/* Recent Activity */}
      <div className="bg-white rounded-xl border border-border p-6">
        <h2 className="font-semibold mb-4">Recent Activity</h2>
        {recentActivity.length===0?(
          <div className="text-center py-8"><p className="text-sm text-muted-foreground mb-4">No activity yet. Start your interview preparation journey!</p><div className="flex gap-2 justify-center"><Link href="/app/resources?tab=question-bank" className="text-xs bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90">Browse Question Bank</Link><Link href="/app/self-test" className="text-xs border border-border px-4 py-2 rounded-lg font-medium hover:bg-accent">Take Finance Quiz</Link></div></div>
        ):(
          <div className="space-y-3">{recentActivity.map((item,i)=><div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0"><div className="w-2 h-2 rounded-full bg-primary shrink-0"/><div className="flex-1 min-w-0"><span className="text-sm">{item.action}</span><span className="text-sm text-muted-foreground"> · {item.detail}</span></div><span className="text-xs text-muted-foreground shrink-0">{item.time}</span></div>)}</div>
        )}
      </div>

      {/* Tips */}
      <div className="bg-white rounded-xl border border-border p-6">
        <h2 className="font-semibold mb-3 flex items-center gap-2"><SparklesIcon size={16} className="text-primary"/>Today&apos;s Tips</h2>
        <ul className="space-y-3 text-sm text-muted-foreground">
          <li className="flex items-start gap-2"><span className="text-primary mt-0.5">💡</span>Practice DCF walkthrough before your next interview — it&apos;s the most common technical question</li>
          <li className="flex items-start gap-2"><span className="text-primary mt-0.5">📊</span>{stats.applications > 0 ? `You have ${stats.applications} application${stats.applications>1?"s":""} in your tracker. Keep updating their status!` : "Add job applications to your tracker from the Job Board"}</li>
          <li className="flex items-start gap-2"><span className="text-primary mt-0.5">⭐</span>Complete all finance quizzes to identify your weak areas and focus your study</li>
          {effectivePlan==="free"&&<li className="flex items-start gap-2"><span className="text-primary mt-0.5">🔓</span>Upgrade to Pro for AI Assistant voice minutes, AI hints, and downloadable resources</li>}
        </ul>
        <Link href="/app/subscription" className="mt-4 inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline">View Plans <ArrowRightIcon size={12}/></Link>
      </div>
    </div>
  );
}

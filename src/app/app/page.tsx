"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/useAuth";
import { getEffectivePlan, checkQuota, type PlanTier } from "@/lib/plans";
import { SparklesIcon, ArrowRightIcon } from "@/components/icons";

// ── Helper: pull real usage/activity data from localStorage ──
function getUsageData(range: "week" | "month"): { voice: number[]; interview: number[] } {
  try {
    const raw = localStorage.getItem("ib_usage_history") || localStorage.getItem("ib_usage");
    if (raw) {
      const d = JSON.parse(raw);
      if (range === "week") {
        const days = (d.daily || []);
        return {
          voice: days.slice(-7).map((x: {v?:number}) => x?.v || 0),
          interview: days.slice(-7).map((x: {i?:number}) => x?.i || 0),
        };
      }
      const weeks = (d.weekly || []);
      return {
        voice: weeks.slice(-4).map((x: {v?:number}) => x?.v || 0),
        interview: weeks.slice(-4).map((x: {i?:number}) => x?.i || 0),
      };
    }
  } catch {}
  // Fallback demo data
  return range === "week"
    ? { voice: [0.2,0.5,0.1,0.8,0.3,1.2,0.0], interview: [0.5,1.0,0.3,1.5,0.8,2.0,0.2] }
    : { voice: [3.1,4.2,2.8,5.0], interview: [5.8,7.1,4.3,8.2] };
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

// ── Usage Chart ────────────────────────────────────────────
function UsageChart() {
  const [range, setRange] = useState<"week" | "month">("week");
  const [showCalendar, setShowCalendar] = useState(false);
  const weekLabels = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const monthLabels = ["W1","W2","W3","W4"];
  const labels = range === "week" ? weekLabels : monthLabels;
  const data = getUsageData(range);
  const maxVal = Math.max(...data.voice, ...data.interview, 0.5);
  const chartH = 100;

  return (
    <div className="bg-white border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Usage {range === "week" ? "This Week" : "This Month"}</h3>
        <div className="flex items-center gap-2">
          <div className="flex gap-1 bg-muted rounded-lg p-0.5">
            {(["week","month"] as const).map(r => (
              <button key={r} onClick={() => setRange(r)} className={`text-[10px] px-3 py-1 rounded-md font-medium capitalize transition-colors ${range === r ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{r}</button>
            ))}
          </div>
          <button onClick={() => setShowCalendar(!showCalendar)} className="text-[10px] text-primary font-medium hover:underline whitespace-nowrap">📅 History</button>
        </div>
      </div>
      <div className="flex items-center gap-4 mb-3">
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-primary" /><span className="text-[10px] text-muted-foreground">Voice Hours</span></div>
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-amber-500" /><span className="text-[10px] text-muted-foreground">Interview Hours</span></div>
      </div>
      <div className="flex items-end gap-3 justify-around h-[155px]">
        {labels.map((l, i) => {
          const vh = (data.voice[i] / maxVal) * chartH;
          const ih = (data.interview[i] / maxVal) * chartH;
          return (
            <div key={l} className="flex flex-col items-center gap-1 flex-1">
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono text-muted-foreground leading-none">{data.voice[i].toFixed(1)}</span>
                <div className="w-3 bg-primary rounded-t-sm transition-all" style={{ height: vh || 2 }} title={`Voice: ${data.voice[i]}h`} />
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[8px] font-mono text-muted-foreground leading-none">{data.interview[i].toFixed(1)}</span>
                <div className="w-3 bg-amber-500 rounded-t-sm transition-all" style={{ height: ih || 2 }} title={`Interview: ${data.interview[i]}h`} />
              </div>
              <span className="text-[9px] text-muted-foreground">{l}</span>
            </div>
          );
        })}
      </div>

      {/* Historical calendar sidebar */}
      {showCalendar && <CalendarHistory range={range} onClose={() => setShowCalendar(false)} />}

      <p className="text-[9px] text-muted-foreground mt-3 text-center">
        Values shown above each bar · Source: your AI usage tracker · {range === "month" ? "Aggregated by week" : "Daily breakdown"}
      </p>
    </div>
  );
}

// ── Historical Calendar Sidebar ────────────────────────────
function CalendarHistory({ range, onClose }: { range: "week" | "month"; onClose: () => void }) {
  const data = getUsageData(range);
  const labels = range === "week" ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] : ["W1","W2","W3","W4"];
  const maxVoice = Math.max(...data.voice, 0.1);
  const maxInterview = Math.max(...data.interview, 0.1);

  function heatColor(val: number, max: number): string {
    if (val === 0) return "bg-muted/50";
    const pct = val / max;
    if (pct > 0.8) return "bg-primary/80";
    if (pct > 0.5) return "bg-primary/50";
    if (pct > 0.2) return "bg-primary/30";
    return "bg-primary/15";
  }

  return (
    <div className="mt-4 border border-border rounded-xl p-4 bg-muted/10">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold">📅 Historical Usage — {range === "week" ? "Daily" : "Weekly"} View</span>
        <button onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground">✕ Close</button>
      </div>
      <div className="space-y-3">
        <div>
          <span className="text-[10px] text-muted-foreground block mb-1.5">Voice Hours</span>
          <div className="flex gap-2">
            {labels.map((l, i) => (
              <div key={l} className="flex flex-col items-center gap-1 flex-1">
                <span className="text-[8px] font-mono font-medium">{data.voice[i].toFixed(1)}h</span>
                <div className={`w-full h-8 rounded-md ${heatColor(data.voice[i], maxVoice)}`} title={`${data.voice[i]}h`} />
                <span className="text-[9px] text-muted-foreground">{l}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <span className="text-[10px] text-muted-foreground block mb-1.5">Interview Hours</span>
          <div className="flex gap-2">
            {labels.map((l, i) => (
              <div key={l} className="flex flex-col items-center gap-1 flex-1">
                <span className="text-[8px] font-mono font-medium">{data.interview[i].toFixed(1)}h</span>
                <div className={`w-full h-8 rounded-md ${heatColor(data.interview[i], maxInterview)}`} title={`${data.interview[i]}h`} />
                <span className="text-[9px] text-muted-foreground">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Activity Chart ─────────────────────────────────────────
function ActivityChart() {
  const [range, setRange] = useState<"week" | "month">("week");
  const weekLabels = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  const monthLabels = ["W1","W2","W3","W4"];
  const labels = range === "week" ? weekLabels : monthLabels;
  const data = getActivityData(range);
  const maxVal = Math.max(...data.interviews, ...data.quizzes, ...data.exams, 1);
  const chartH = 75;

  return (
    <div className="bg-white border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Activity {range === "week" ? "This Week" : "This Month"}</h3>
        <div className="flex gap-1 bg-muted rounded-lg p-0.5">
          {(["week","month"] as const).map(r => (
            <button key={r} onClick={() => setRange(r)} className={`text-[10px] px-3 py-1 rounded-md font-medium capitalize transition-colors ${range === r ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{r}</button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-4 mb-3 flex-wrap">
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-blue-500" /><span className="text-[10px] text-muted-foreground">Interviews</span></div>
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-purple-500" /><span className="text-[10px] text-muted-foreground">Quizzes</span></div>
        <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-green-500" /><span className="text-[10px] text-muted-foreground">Exams</span></div>
      </div>
      <div className="flex items-end gap-3 justify-around h-[135px]">
        {labels.map((l, i) => (
          <div key={l} className="flex flex-col items-center gap-1 flex-1">
            <div className="flex flex-col items-center">
              <span className="text-[7px] font-mono text-muted-foreground leading-none">{data.interviews[i]}</span>
              <div className="w-2.5 bg-blue-500 rounded-t-sm transition-all" style={{ height: (data.interviews[i]/maxVal)*chartH || 1 }} />
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[7px] font-mono text-muted-foreground leading-none">{data.quizzes[i]}</span>
              <div className="w-2.5 bg-purple-500 rounded-t-sm transition-all" style={{ height: (data.quizzes[i]/maxVal)*chartH || 1 }} />
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[7px] font-mono text-muted-foreground leading-none">{data.exams[i]}</span>
              <div className="w-2.5 bg-green-500 rounded-t-sm transition-all" style={{ height: (data.exams[i]/maxVal)*chartH || 1 }} />
            </div>
            <span className="text-[9px] text-muted-foreground">{l}</span>
          </div>
        ))}
      </div>
      <p className="text-[9px] text-muted-foreground mt-3 text-center">Values shown above each bar · Source: your activity history</p>
    </div>
  );
}

// ── Leaderboard (demo data — replace with real user data in production) ──
const DEMO_LEADERBOARD = [
  { id: "u1", username: "sharp_panda_2847", initials: "SP", location: "New York, US", region: "North America", hoursUsed: 14.2, timeInApp: "32h", appsSubmitted: 45, appsPassed: 3, rank: 1 },
  { id: "u2", username: "calm_falcon_6102", initials: "CF", location: "London, UK", region: "Europe", hoursUsed: 12.8, timeInApp: "28h", appsSubmitted: 38, appsPassed: 2, rank: 2 },
  { id: "u3", username: "keen_otter_3951", initials: "KO", location: "Seoul, KR", region: "Asia", hoursUsed: 11.5, timeInApp: "25h", appsSubmitted: 52, appsPassed: 4, rank: 3 },
  { id: "u4", username: "bright_wolf_7284", initials: "BW", location: "Toronto, CA", region: "North America", hoursUsed: 10.1, timeInApp: "22h", appsSubmitted: 30, appsPassed: 2, rank: 4 },
  { id: "u5", username: "swift_raven_1539", initials: "SR", location: "Madrid, ES", region: "Europe", hoursUsed: 9.4, timeInApp: "20h", appsSubmitted: 35, appsPassed: 3, rank: 5 },
  { id: "u6", username: "bold_tiger_8462", initials: "BT", location: "Mumbai, IN", region: "Asia", hoursUsed: 8.7, timeInApp: "18h", appsSubmitted: 28, appsPassed: 2, rank: 6 },
  { id: "u7", username: "clear_eagle_2710", initials: "CE", location: "Lagos, NG", region: "Africa", hoursUsed: 8.2, timeInApp: "16h", appsSubmitted: 22, appsPassed: 1, rank: 7 },
  { id: "u8", username: "eager_fox_5038", initials: "EF", location: "São Paulo, BR", region: "South America", hoursUsed: 7.5, timeInApp: "15h", appsSubmitted: 20, appsPassed: 1, rank: 8 },
];

const RANK_BADGES: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

function Leaderboard() {
  const [region, setRegion] = useState("All");
  const regions = ["All","North America","Europe","Asia","South America","Africa"];
  const filtered = region === "All" ? DEMO_LEADERBOARD : DEMO_LEADERBOARD.filter(e => e.region === region);

  return (
    <div className="bg-white border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="font-semibold">Leaderboard</h3>
          {/* NOTE: Before this leaderboard is shown to real users in production, it needs either real user data behind it or a renewed disclosure that rankings are illustrative. */}
        </div>
        <select value={region} onChange={e => setRegion(e.target.value)} className="text-[10px] border border-border rounded-lg px-2.5 py-1.5 bg-white">
          {regions.map(r => <option key={r} value={r}>{r === "All" ? "🌍 All Regions" : r}</option>)}
        </select>
      </div>
      <div className="space-y-2">
        {filtered.map((e, i) => (
          <div key={e.id} className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${i % 2 === 0 ? "bg-muted/20" : ""} hover:bg-muted/40`}>
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
              {e.rank <= 3 ? RANK_BADGES[e.rank] : e.rank}
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">{e.initials}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">@{e.username}</span>
                {e.rank <= 3 && <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-medium">Top {e.rank}</span>}
              </div>
              <div className="text-[10px] text-muted-foreground">{e.location} · {e.timeInApp} in app · {e.hoursUsed}h AI</div>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-xs font-semibold text-green-600">{e.appsPassed}/{e.appsSubmitted}</div>
              <div className="text-[9px] text-muted-foreground">passed</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Dashboard Page ─────────────────────────────────────────
export default function DashboardPage() {
  const { user } = useAuth();
  const [effectivePlan] = useState<PlanTier>(() => {
    try { let s: PlanTier = "free"; const r = localStorage.getItem("ib_subscription"); if (r) { const d = JSON.parse(r); if (d.status === "active" || d.status === "trialing") s = d.plan; } return getEffectivePlan(s); }
    catch { return "free"; }
  });

  const [stats] = useState(() => {
    try {
      const sessions = JSON.parse(localStorage.getItem("ib_interview_sessions") || "[]");
      const apps = JSON.parse(localStorage.getItem("ib_applications") || "[]");
      const quizResults = JSON.parse(localStorage.getItem("gank_self_test_results") || "[]");
      return { interviews: sessions.length, applications: apps.length, quizzes: quizResults.length, notes: parseInt(localStorage.getItem("ib_notes_count") || "0") || 0, avgScore: sessions.filter((s: {aiScore: number}) => s.aiScore).length > 0 ? Math.round(sessions.filter((s: {aiScore: number}) => s.aiScore).reduce((a: number, s: {aiScore: number}) => a + s.aiScore, 0) / sessions.filter((s: {aiScore: number}) => s.aiScore).length) : 0 };
    } catch { return { interviews:0, applications:0, quizzes:0, notes:0, avgScore:0 }; }
  });

  const [recentActivity] = useState(() => {
    try {
      const sessions = JSON.parse(localStorage.getItem("ib_interview_sessions") || "[]");
      const apps = JSON.parse(localStorage.getItem("ib_applications") || "[]");
      const quizResults = JSON.parse(localStorage.getItem("gank_self_test_results") || "[]");
      const a: {action:string;detail:string;time:string}[] = [];
      sessions.slice(0,3).forEach((s:{name:string;company:string;date:string}) => a.push({action:"Practice interview",detail:`${s.name} · ${s.company}`,time:s.date}));
      apps.filter((ap:{status:string})=>ap.status!=="Saved").slice(0,2).forEach((ap:{company:string;role:string;status:string;appliedDate:string}) => a.push({action:`Application ${ap.status}`,detail:`${ap.company} · ${ap.role}`,time:ap.appliedDate}));
      quizResults.slice(0,2).forEach((q:{date:string;score:number}) => a.push({action:"Finance Quiz completed",detail:`Score: ${q.score}%`,time:q.date}));
      return a.slice(0,6);
    } catch { return []; }
  });

  const voiceQuota = checkQuota("voiceHours", effectivePlan);
  const interviewQuota = checkQuota("interviewHours", effectivePlan);

  return (
    <div className="space-y-6">
      {user?.isGuest && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
          <div><div className="font-semibold text-blue-800 text-sm">Browsing as Guest</div><div className="text-xs text-blue-600 mt-0.5">Sign in to save progress and access all features</div></div>
          <Link href="/auth/login" className="shrink-0 bg-gradient-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">Sign In</Link>
        </div>
      )}

      <div className={`rounded-2xl p-4 flex items-center justify-between ${effectivePlan !== "free" ? "bg-primary/5 border border-primary/20" : "bg-muted/50 border border-border"}`}>
        <div className="flex items-center gap-3">
          <span className="capitalize font-semibold text-sm">{effectivePlan} Plan</span>
          <span className={`text-[9px] px-2 py-0.5 rounded-full font-medium ${effectivePlan==="premium"?"bg-amber-100 text-amber-700":effectivePlan==="pro"?"bg-primary/10 text-primary":"bg-muted text-muted-foreground"}`}>{effectivePlan==="free"?"Upgrade for more":effectivePlan==="pro"?"Pro":"Premium"}</span>
        </div>
        {effectivePlan === "free" && <Link href="/app/subscription" className="text-xs text-primary font-medium hover:underline">Upgrade →</Link>}
      </div>

      <div><h1 className="text-2xl font-bold text-foreground">Welcome back{user?.isGuest?"":`, ${user?.name?.split(" ")[0]||""}`}</h1><p className="text-sm text-muted-foreground mt-1">Your interview preparation dashboard</p></div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[{l:"Practice Sessions",v:stats.interviews,c:"text-blue-600"},{l:"Applications",v:stats.applications,c:"text-green-600"},{l:"Quizzes Taken",v:stats.quizzes,c:"text-purple-600"},{l:"Avg Score",v:stats.avgScore>0?`${stats.avgScore}%`:"—",c:stats.avgScore>=80?"text-green-600":"text-amber-600"}].map(s=>(
          <div key={s.l} className="bg-white rounded-xl border border-border p-4 hover:shadow-sm transition-shadow"><div className="text-xs text-muted-foreground mb-1">{s.l}</div><div className={`text-2xl font-bold ${s.c}`}>{s.v}</div></div>
        ))}
      </div>

      {/* AI Usage hours */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">AI Voice Hours</span><span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{voiceQuota.limit===0?"Free tier — locked":voiceQuota.limit===999?"Unlimited":`${voiceQuota.used}/${voiceQuota.limit} hrs`}</span></div>
          <div className="flex items-end gap-2"><span className="text-3xl font-bold">{voiceQuota.limit===999?"∞":voiceQuota.limit===0?"0":Math.max(0,voiceQuota.limit-voiceQuota.used).toFixed(1)}</span><span className="text-sm text-muted-foreground mb-0.5">{voiceQuota.limit===0?"hours (upgrade to unlock)":"hours remaining"}</span></div>
          {voiceQuota.limit>0&&voiceQuota.limit!==999&&<div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden"><div className={`h-full rounded-full ${voiceQuota.used/voiceQuota.limit>0.8?"bg-red-500":"bg-primary"}`} style={{width:`${Math.min(100,(voiceQuota.used/voiceQuota.limit)*100)}%`}}/></div>}
        </div>
        <div className="bg-white rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3"><span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">AI Interview Hours</span><span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{interviewQuota.limit===0?"Free tier — locked":interviewQuota.limit===999?"Unlimited":`${interviewQuota.used}/${interviewQuota.limit} hrs`}</span></div>
          <div className="flex items-end gap-2"><span className="text-3xl font-bold">{interviewQuota.limit===999?"∞":interviewQuota.limit===0?"0":Math.max(0,interviewQuota.limit-interviewQuota.used).toFixed(1)}</span><span className="text-sm text-muted-foreground mb-0.5">{interviewQuota.limit===0?"hours (upgrade to unlock)":"hours remaining"}</span></div>
          {interviewQuota.limit>0&&interviewQuota.limit!==999&&<div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden"><div className={`h-full rounded-full ${interviewQuota.used/interviewQuota.limit>0.8?"bg-red-500":"bg-primary"}`} style={{width:`${Math.min(100,(interviewQuota.used/interviewQuota.limit)*100)}%`}}/></div>}
        </div>
      </div>

      {/* Usage chart + Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <UsageChart />
        <Leaderboard />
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
          {effectivePlan==="free"&&<li className="flex items-start gap-2"><span className="text-primary mt-0.5">🔓</span>Upgrade to Pro for AI voice hours, Live Coach hints, and unlimited mock interviews</li>}
        </ul>
        <Link href="/app/subscription" className="mt-4 inline-flex items-center gap-1 text-xs text-primary font-medium hover:underline">View Plans <ArrowRightIcon size={12}/></Link>
      </div>
    </div>
  );
}

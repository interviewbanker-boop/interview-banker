"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { ArrowRightIcon, CheckCircleIcon, SearchIcon, SparklesIcon } from "@/components/icons";

interface ExamRecord {
  id: string; name: string; company: string; role: string; date: string; duration: string;
  status: "Upcoming"|"In Progress"|"Completed"|"Reviewed"; questionsAsked: number;
  questionQuality: "Excellent"|"Good"|"Average"|"Poor"; aiScore: number | null;
  aiFeedback: string; transcript: string; notes: string;
}

const statusConfig: Record<string,{label:string;className:string}> = {
  Upcoming: {label:"Upcoming",className:"bg-blue-50 text-blue-600"},
  "In Progress": {label:"In Progress",className:"bg-amber-50 text-amber-600"},
  Completed: {label:"Completed",className:"bg-green-50 text-green-600"},
  Reviewed: {label:"Reviewed",className:"bg-purple-50 text-purple-600"},
};

const qualityColors: Record<string,string> = { Excellent:"text-green-600", Good:"text-blue-600", Average:"text-amber-600", Poor:"text-red-500" };

export default function ExamsPage() {
  const { user: fbUser, loading: authLoading } = useFirebaseAuth();
  const isGuest = fbUser?.isGuest ?? true;

  const [exams, setExams] = useState<ExamRecord[]>(() => {
    if (typeof window !== "undefined") {
      try { const s = localStorage.getItem("ib_exams"); return s ? JSON.parse(s) : []; } catch { return []; }
    }
    return [];
  });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [viewTranscript, setViewTranscript] = useState<string | null>(null);
  const [newExam, setNewExam] = useState({ name:"", company:"", role:"", date:new Date().toISOString().split("T")[0], duration:"60 min" });

  const save = (e: ExamRecord[]) => { setExams(e); localStorage.setItem("ib_exams", JSON.stringify(e)); };

  const addExam = () => {
    if (!newExam.name.trim()) return;
    const exam: ExamRecord = { id: Date.now().toString(36), ...newExam, status: "Upcoming", questionsAsked: 0, questionQuality: "Good", aiScore: null, aiFeedback: "", transcript: "", notes: "" };
    save([exam, ...exams]);
    setNewExam({ name:"", company:"", role:"", date:new Date().toISOString().split("T")[0], duration:"60 min" });
  };

  const update = (id: string, field: string, value: string | number | null) => {
    save(exams.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const simulateAI = (id: string) => {
    const feedbacks = [
      "Strong performance on technical questions. Demonstrated solid understanding of DCF and LBO concepts. Consider practicing more market-based questions. Overall communication was clear and structured.",
      "Good effort. Technical foundation is solid but could improve on valuation walkthroughs. Behavioral answers were compelling. Practice more brain teasers for next round.",
    ];
    update(id, "aiFeedback", feedbacks[Math.floor(Math.random() * feedbacks.length)]);
    update(id, "aiScore", Math.floor(Math.random() * 30) + 65);
    update(id, "questionsAsked", Math.floor(Math.random() * 8) + 5);
    update(id, "questionQuality", (["Excellent","Good","Average"] as const)[Math.floor(Math.random() * 3)]);
    update(id, "status", "Completed");
    update(id, "transcript", `[${new Date().toISOString()}] Interview Recording Transcript\n\nInterviewer: Welcome to the interview. Let's start with a DCF walkthrough.\nCandidate: A DCF values a company based on the present value of its future free cash flows. There are five key steps: project unlevered FCF for 5-10 years, calculate WACC, determine terminal value, discount cash flows, and bridge to equity value.\n\nInterviewer: Good. Now walk me through an LBO.\nCandidate: An LBO is a leveraged buyout where a PE firm acquires a company using significant debt. The key return drivers are EBITDA growth, debt paydown, and multiple expansion...`);
  };

  const filtered = exams.filter(e => {
    if (filter !== "All" && e.status !== filter) return false;
    if (search) { const q = search.toLowerCase(); if (!e.name.toLowerCase().includes(q) && !e.company.toLowerCase().includes(q)) return false; }
    return true;
  });

  const stats = { total: exams.length, completed: exams.filter(e => e.status === "Completed" || e.status === "Reviewed").length, avgScore: exams.filter(e => e.aiScore).reduce((s,e) => s + (e.aiScore||0), 0) / (exams.filter(e => e.aiScore).length || 1), reviewed: exams.filter(e => e.status === "Reviewed").length };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (isGuest) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-2">Interview & Exam Records</h2>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">Sign in to record your interviews, get AI feedback, and track your performance over time.</p>
        <Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Sign In to Get Started</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-foreground">Interview & Exam Records</h1><p className="text-sm text-muted-foreground mt-1">AI-powered feedback, transcripts, and performance tracking</p></div>
        <Link href="/app/ai-assistant" className="bg-gradient-brand text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 flex items-center gap-1.5"><SparklesIcon size={14}/> AI Assistant</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[{label:"Total Exams",value:stats.total,color:"text-blue-600"},{label:"Completed",value:stats.completed,color:"text-green-600"},{label:"Avg AI Score",value:stats.completed > 0 ? `${Math.round(stats.avgScore)}%` : "—",color:"text-primary"},{label:"Reviewed",value:stats.reviewed,color:"text-purple-600"}].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-border p-4 text-center"><div className={`text-2xl font-bold ${s.color}`}>{s.value}</div><div className="text-xs text-muted-foreground mt-1">{s.label}</div></div>
        ))}
      </div>

      {/* Add exam */}
      <div className="bg-white border border-border rounded-xl p-4">
        <h3 className="text-sm font-semibold mb-3">Record New Interview/Exam</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input placeholder="Exam Name" value={newExam.name} onChange={e => setNewExam({...newExam, name:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <input placeholder="Company" value={newExam.company} onChange={e => setNewExam({...newExam, company:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <input placeholder="Role" value={newExam.role} onChange={e => setNewExam({...newExam, role:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <input type="date" value={newExam.date} onChange={e => setNewExam({...newExam, date:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <input placeholder="Duration" value={newExam.duration} onChange={e => setNewExam({...newExam, duration:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
        </div>
        <button onClick={addExam} disabled={!newExam.name.trim()} className="mt-3 text-xs bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 disabled:opacity-50">Add Exam</button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative w-40"><SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs border border-border rounded-lg bg-white"/></div>
        {["All","Upcoming","In Progress","Completed","Reviewed"].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={cn("text-[10px] px-2.5 py-1 rounded-full font-medium transition-colors", filter === s ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent")}>{s}</button>
        ))}
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} exams</span>
      </div>

      {/* Exams table */}
      <div className="bg-white border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-muted/30 border-b border-border">
              {["Exam","Company","Role","Date","Duration","Q's Asked","Q Quality","AI Score","Status","Transcript","Actions"].map(h => <th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground whitespace-nowrap">{h}</th>)}
            </tr></thead>
            <tbody>
              {filtered.map(e => {
                const s = statusConfig[e.status];
                return (
                  <tr key={e.id} className="border-b border-border hover:bg-muted/10 transition-colors">
                    <td className="p-3 font-medium text-xs">{e.name}</td>
                    <td className="p-3 text-xs text-muted-foreground">{e.company}</td>
                    <td className="p-3 text-xs text-muted-foreground">{e.role}</td>
                    <td className="p-3 text-xs text-muted-foreground">{e.date}</td>
                    <td className="p-3 text-xs text-muted-foreground">{e.duration}</td>
                    <td className="p-3 text-xs text-center">{e.questionsAsked || "—"}</td>
                    <td className="p-3"><span className={cn("text-[10px] font-medium", qualityColors[e.questionQuality] || "text-muted-foreground")}>{e.questionQuality || "—"}</span></td>
                    <td className="p-3">{e.aiScore !== null ? <span className={cn("text-sm font-bold", e.aiScore >= 80 ? "text-green-600" : e.aiScore >= 60 ? "text-amber-600" : "text-red-600")}>{e.aiScore}%</span> : <span className="text-xs text-muted-foreground">—</span>}</td>
                    <td className="p-3">
                      <select value={e.status} onChange={ev => update(e.id, "status", ev.target.value)} className="text-[10px] border border-border rounded-lg px-2 py-1">
                        {Object.keys(statusConfig).map(st => <option key={st} value={st}>{statusConfig[st].label}</option>)}
                      </select>
                    </td>
                    <td className="p-3">
                      {e.transcript ? (
                        <button onClick={() => setViewTranscript(viewTranscript === e.id ? null : e.id)} className="text-[10px] text-primary font-medium hover:underline">View</button>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1.5">
                        {e.status !== "Completed" && e.status !== "Reviewed" && (
                          <button onClick={() => simulateAI(e.id)} className="text-[10px] bg-gradient-brand text-white px-2.5 py-1 rounded-full font-medium hover:opacity-90">🤖 Simulate AI</button>
                        )}
                        <button onClick={() => { if (confirm("Delete?")) save(exams.filter(x => x.id !== e.id)); }} className="text-[10px] text-red-400 hover:text-red-600">🗑️</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="text-center py-12 text-muted-foreground text-sm">No exams yet. Add one above or use the AI Assistant to record an interview.</div>}
      </div>

      {/* Transcript viewer */}
      {viewTranscript && (
        <div className="bg-white border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Interview Transcript</h3>
            <button onClick={() => setViewTranscript(null)} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
          </div>
          {(() => {
            const e = exams.find(x => x.id === viewTranscript);
            return (
              <div className="space-y-4">
                <pre className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap bg-gray-950 text-gray-300 rounded-xl p-4 max-h-96 overflow-y-auto">{e?.transcript || "No transcript available."}</pre>
                {e?.aiFeedback && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2"><SparklesIcon size={14} className="text-blue-600"/><span className="text-sm font-semibold text-blue-900">AI Feedback {e.aiScore && `(${e.aiScore}%)`}</span></div>
                    <p className="text-xs text-blue-800 leading-relaxed">{e.aiFeedback}</p>
                  </div>
                )}
                {e && <div className="flex gap-2"><input placeholder="Add notes..." value={e.notes} onChange={ev => update(e.id, "notes", ev.target.value)} className="flex-1 text-xs border border-border rounded-lg px-3 py-2" /><button onClick={() => update(e.id, "status", "Reviewed")} className="text-xs bg-purple-600 text-white px-3 py-1.5 rounded-lg">Mark Reviewed</button></div>}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

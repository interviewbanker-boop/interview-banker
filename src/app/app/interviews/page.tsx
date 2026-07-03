"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/useAuth";
import { MicIcon, ZapIcon, CheckCircleIcon, ArrowRightIcon, SearchIcon } from "@/components/icons";

interface PracticeSession {
  id: string; name: string; company: string; role: string; date: string;
  type: "Recorded" | "AI Mock" | "Live Notes"; duration: string;
  questions: number; score: number | null; feedback: string; transcript: string;
  status: "Completed" | "In Progress";
}

export default function InterviewsPage() {
  const { user } = useAuth();
  const isGuest = user?.isGuest;
  const [sessions, setSessions] = useState<PracticeSession[]>(() => {
    if (typeof window !== "undefined") { try { const s = localStorage.getItem("ib_practice_sessions"); return s ? JSON.parse(s) : []; } catch { return []; } }
    return [];
  });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showTranscript, setShowTranscript] = useState<string | null>(null);

  const filtered = sessions.filter(s => {
    if (filter !== "All" && s.type !== filter) return false;
    if (search) { const q = search.toLowerCase(); if (!s.name.toLowerCase().includes(q) && !s.company.toLowerCase().includes(q)) return false; }
    return true;
  });

  const stats = { total: sessions.length, recorded: sessions.filter(s => s.type === "Recorded").length, mock: sessions.filter(s => s.type === "AI Mock").length, avgScore: sessions.filter(s => s.score).reduce((a,s) => a + (s.score||0), 0) / (sessions.filter(s => s.score).length || 1) };

  if (isGuest) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-2">Interview Practice Hub</h2>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">Sign in to record practice interviews, get AI feedback with scores, transcripts, and detailed analysis.</p>
        <Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Sign In to Start Practicing</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-foreground">Interview Practice Hub</h1><p className="text-sm text-muted-foreground mt-1">Record, transcribe, and get AI-powered feedback on every session</p></div>
        <div className="flex gap-2">
          <Link href="/app/ai-assistant" className="bg-gradient-brand text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 flex items-center gap-1.5"><MicIcon size={14}/> AI Assistant</Link>
          <Link href="/app/recruitment-progress" className="border border-border px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-accent">Tracker</Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[{label:"Total Sessions",value:stats.total,color:"text-blue-600"},{label:"Recorded",value:stats.recorded,color:"text-green-600"},{label:"AI Mock",value:stats.mock,color:"text-purple-600"},{label:"Avg Score",value:stats.total > 0 ? `${Math.round(stats.avgScore)}%` : "—",color:"text-primary"}].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-border p-4 text-center"><div className={`text-2xl font-bold ${s.color}`}>{s.value}</div><div className="text-xs text-muted-foreground mt-1">{s.label}</div></div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {icon:"🎤",title:"Record Practice Interview",desc:"Record yourself answering real finance questions. Get AI transcription and feedback.",href:"/app/ai-assistant",color:"from-blue-500 to-blue-600"},
          {icon:"🤖",title:"AI Mock Interview",desc:"Configure a full mock interview with company-specific questions and AI evaluation.",href:"/app/mock-interview",color:"from-purple-500 to-purple-600"},
          {icon:"📝",title:"Take Finance Quiz",desc:"Test your knowledge with 6 finance quizzes. Instant grading with explanations.",href:"/app/quizzes",color:"from-green-500 to-green-600"},
        ].map(a => (
          <Link key={a.title} href={a.href} className={`bg-gradient-to-br ${a.color} text-white rounded-2xl p-6 hover:shadow-lg transition-all hover:scale-[1.02]`}>
            <div className="text-2xl mb-3">{a.icon}</div><h3 className="font-semibold text-sm mb-1">{a.title}</h3><p className="text-xs opacity-80">{a.desc}</p>
          </Link>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative w-48"><SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input placeholder="Search sessions..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-xs border border-border rounded-lg bg-white"/></div>
        {["All","Recorded","AI Mock","Live Notes"].map(f => <button key={f} onClick={() => setFilter(f)} className={cn("text-[10px] px-2.5 py-1 rounded-full font-medium transition-colors", filter===f?"bg-primary text-white":"bg-muted text-muted-foreground hover:bg-accent")}>{f}</button>)}
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} sessions</span>
      </div>

      {/* Sessions list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-12 text-center">
            <MicIcon size={32} className="text-muted-foreground mx-auto mb-4"/>
            <h3 className="font-semibold mb-2">No practice sessions yet</h3>
            <p className="text-sm text-muted-foreground mb-4">Start your first practice interview to see your sessions here.</p>
            <Link href="/app/ai-assistant" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90 inline-flex items-center gap-2">Start Recording <ArrowRightIcon size={14}/></Link>
          </div>
        ) : (
          filtered.map(s => (
            <div key={s.id} className="bg-white border border-border rounded-xl p-5 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full", s.type==="Recorded"?"bg-blue-50 text-blue-600":s.type==="AI Mock"?"bg-purple-50 text-purple-600":"bg-green-50 text-green-600")}>{s.type}</span>
                    <h4 className="font-semibold text-sm">{s.name}</h4>
                    {s.score !== null && <span className={cn("text-xs font-bold ml-auto", s.score>=80?"text-green-600":"text-amber-600")}>{s.score}%</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{s.company} · {s.role} · {s.date} · {s.duration}</div>
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span>{s.questions} questions</span>
                    <span>·</span>
                    <span>{s.status}</span>
                  </div>
                  {s.feedback && <div className="mt-2 text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-1.5 line-clamp-2">{s.feedback}</div>}
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button onClick={() => setShowTranscript(showTranscript === s.id ? null : s.id)} className="text-[10px] text-primary font-medium hover:underline">Transcript</button>
                  <Link href="/app/exams" className="text-[10px] text-muted-foreground hover:text-foreground">Exam View</Link>
                </div>
              </div>
              {showTranscript === s.id && (
                <div className="mt-3 p-3 bg-gray-950 rounded-lg max-h-48 overflow-y-auto">
                  <pre className="text-xs text-gray-300 whitespace-pre-wrap">{s.transcript || "No transcript recorded."}</pre>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

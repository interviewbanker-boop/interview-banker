"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { cn } from "@/lib/utils";
import { DownloadIcon, ChevronDownIcon } from "@/components/icons";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUESTION_BANK_1000 } from "@/lib/questionBank1000";
import CommunityForum from "@/components/CommunityForum";
import InlineJobBoard from "@/components/InlineJobBoard";

// Merge all question sources
interface DisplayQuestion { id: string; text: string; category: string; difficulty: string; answer: string; topics: string[]; }
const ALL_QUESTIONS: DisplayQuestion[] = [
  ...FINANCE_QUESTIONS.map(q => ({ id: q.id, text: q.text, category: q.category, difficulty: q.difficulty, answer: q.sampleAnswer, topics: q.expectedTopics })),
  ...QUESTION_BANK_1000.map((q, i) => ({ id: `bk${i}`, text: q.text, category: q.category, difficulty: q.difficulty, answer: q.explanation, topics: q.companies })),
];
const UNIQUE_CATEGORIES = ["All", ...new Set(ALL_QUESTIONS.map(q => q.category))].slice(0, 15);
const UNIQUE_DIFFICULTIES = ["All", ...new Set(ALL_QUESTIONS.map(q => q.difficulty))];

const studyMaterials = [
  { title:"Investment Banking Recruiting Guide 2026", type:"PDF", size:"2.4MB" },
  { title:"Top 100 Investment Banking Interview Questions", type:"PDF", size:"1.8MB" },
  { title:"Financial Modeling Best Practices", type:"PDF", size:"3.1MB" },
  { title:"Behavioral Interview STAR Template", type:"Word", size:"0.5MB" },
];

function QuizIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>
  );
}

function ResourcesContent() {
  const { user } = useAuth();
  const isGuest = user?.isGuest;
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "question-bank";
  const [filterCat, setFilterCat] = useState("All");
  const [filterDiff, setFilterDiff] = useState("All");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const perPage = 12;

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id); else next.add(id);
    setExpanded(next);
  };

  const filtered = ALL_QUESTIONS.filter(q => {
    if (filterCat !== "All" && q.category !== filterCat) return false;
    if (filterDiff !== "All" && q.difficulty !== filterDiff) return false;
    if (search) { const s = search.toLowerCase(); if (!q.text.toLowerCase().includes(s) && !q.answer.toLowerCase().includes(s)) return false; }
    return true;
  });

  const displayed = filtered.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-foreground">Resource Center</h1><p className="text-sm text-muted-foreground mt-1">Comprehensive finance question database and study materials</p></div>
    {activeTab === "question-bank" && (
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-semibold text-lg">Finance Question Database</h3>
            <p className="text-sm text-muted-foreground">{ALL_QUESTIONS.length}+ questions across {UNIQUE_CATEGORIES.length - 1} categories. Click any question to expand and view the answer.</p>
          </div>
          <Link href="/app/self-test" className="bg-amber-500 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-amber-600 transition-colors flex items-center gap-2 shadow-sm">
            <QuizIcon size={16}/> Take Finance Quiz
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center bg-white border border-border rounded-xl p-3">
          <input placeholder="Search questions..." value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} className="text-xs border border-border rounded-lg px-3 py-2 w-48" />
          <select value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(0); }} className="text-xs border border-border rounded-lg px-3 py-2">
            {UNIQUE_CATEGORIES.map(c => <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>)}
          </select>
          <select value={filterDiff} onChange={e => { setFilterDiff(e.target.value); setPage(0); }} className="text-xs border border-border rounded-lg px-3 py-2">
            {UNIQUE_DIFFICULTIES.map(d => <option key={d} value={d}>{d === "All" ? "All Levels" : d}</option>)}
          </select>
          <span className="text-xs text-muted-foreground ml-auto">{filtered.length} questions</span>
        </div>

        {/* Question list */}
        <div className="space-y-2">
          {displayed.map(q => (
            <div key={q.id} className="bg-white border border-border rounded-xl overflow-hidden hover:border-primary/20 transition-all">
              <button onClick={() => toggle(q.id)} className="w-full flex items-start justify-between p-4 text-left hover:bg-muted/20 transition-colors">
                <div className="flex-1 min-w-0 pr-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",
                      q.difficulty === "Analyst" ? "bg-green-50 text-green-600" : q.difficulty === "Associate" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600")}>{q.difficulty}</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.category}</span>
                    <span className="text-[10px] text-muted-foreground">{q.topics?.slice(0, 2).join(", ") || ""}</span>
                  </div>
                  <h4 className="font-medium text-sm text-foreground">{q.text}</h4>
                </div>
                <ChevronDownIcon size={16} className={cn("text-muted-foreground shrink-0 mt-1 transition-transform", expanded.has(q.id) && "rotate-180")} />
              </button>
              {expanded.has(q.id) && (
                <div className="px-4 pb-4 border-t border-border">
                  <div className="mt-3 p-3 bg-muted/30 rounded-lg">
                    {isGuest ? (
                      <div className="text-center py-2">
                        <p className="text-xs text-muted-foreground mb-2">Sign in to view the sample answer</p>
                        <Link href="/auth/login" className="text-xs bg-gradient-brand text-white px-4 py-1.5 rounded-full font-medium hover:opacity-90">Sign In</Link>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground leading-relaxed">{q.answer}</p>
                    )}
                  </div>
                  {!isGuest && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {q.topics?.map(t => <span key={t} className="text-[9px] bg-white border border-border px-1.5 py-0.5 rounded">{t}</span>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && <div className="text-center py-12 text-muted-foreground text-sm bg-white border border-border rounded-xl">No questions match your filters.</div>}
        </div>

        {/* Pagination — smart window */}
        {totalPages > 1 && (() => {
          const windowSize = 5;
          let start = Math.max(0, page - Math.floor(windowSize / 2));
          const end = Math.min(totalPages, start + windowSize);
          if (end - start < windowSize) start = Math.max(0, end - windowSize);
          const pages = Array.from({ length: end - start }, (_, i) => start + i);
          return (
            <div className="flex items-center justify-center gap-1 mt-6">
              <button onClick={() => setPage(0)} disabled={page === 0} className="w-9 h-9 rounded-xl border border-border flex items-center justify-center disabled:opacity-20 hover:bg-accent transition-colors text-xs font-medium">«</button>
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="w-9 h-9 rounded-xl border border-border flex items-center justify-center disabled:opacity-20 hover:bg-accent transition-colors text-xs">‹</button>
              {start > 0 && <span className="px-1 text-muted-foreground text-xs">…</span>}
              {pages.map(i => (
                <button key={i} onClick={() => setPage(i)} className={cn("w-9 h-9 rounded-xl text-xs font-medium transition-all", page === i ? "bg-primary text-white shadow-sm" : "hover:bg-accent text-muted-foreground")}>{i + 1}</button>
              ))}
              {end < totalPages && <span className="px-1 text-muted-foreground text-xs">…</span>}
              <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} className="w-9 h-9 rounded-xl border border-border flex items-center justify-center disabled:opacity-20 hover:bg-accent transition-colors text-xs">›</button>
              <button onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1} className="w-9 h-9 rounded-xl border border-border flex items-center justify-center disabled:opacity-20 hover:bg-accent transition-colors text-xs font-medium">»</button>
            </div>
          );
        })()}

        <div className="text-center pt-6">
          <Link href="/app/self-test" className="inline-flex items-center gap-2 bg-amber-500 text-white px-6 py-3 rounded-xl text-sm font-semibold hover:bg-amber-600 transition-colors shadow-sm">
            <QuizIcon size={18}/> Take Finance Quiz</Link>
        </div>
      </div>
    )}

    {activeTab === "resources" && (
      <div className="bg-white rounded-xl border border-border p-6 space-y-4">
        <h3 className="font-semibold text-lg">Study Materials</h3>
        <p className="text-sm text-muted-foreground">Curated resources for your interview preparation</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{studyMaterials.map(m => (
          <div key={m.title} className="border border-border rounded-xl p-4 hover:border-primary/20 transition-colors">
            <div className="flex items-start justify-between">
              <div><h4 className="font-medium text-sm mb-1">{m.title}</h4><span className="text-xs text-muted-foreground">{m.type} · {m.size}</span></div>
              <button className="text-primary hover:bg-primary/10 rounded-lg p-1.5 transition-colors"><DownloadIcon size={16}/></button>
            </div>
          </div>
        ))}</div>
      </div>
    )}
    {activeTab === "community" && <CommunityForum />}
    {activeTab === "jobs" && <InlineJobBoard />}
  </div>;
}

export default function ResourcesPage() {
  return <Suspense fallback={<div className="p-8 text-muted-foreground text-sm">Loading...</div>}><ResourcesContent/></Suspense>;
}

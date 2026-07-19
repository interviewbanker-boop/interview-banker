"use client";

import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { getEffectivePlan, type PlanTier } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, BookOpenIcon } from "@/components/icons";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUESTION_BANK_1000 } from "@/lib/questionBank1000";
import CommunityForum from "@/components/CommunityForum";
import InlineJobBoard from "@/components/InlineJobBoard";
import CvTemplateBrowser from "@/components/CvTemplateBrowser";
import DownloadableResources from "@/components/DownloadableResources";
import ResearchToolkit from "@/components/ResearchToolkit";
import { COURSE_MODULES } from "@/lib/courseManifest";

// Merge all question sources
interface DisplayQuestion { id: string; text: string; category: string; difficulty: string; answer: string; topics: string[]; region: string; }
const ALL_QUESTIONS: DisplayQuestion[] = [
  ...FINANCE_QUESTIONS.map(q => ({ id: q.id, text: q.text, category: q.category, difficulty: q.difficulty, answer: q.sampleAnswer, topics: q.expectedTopics, region: q.region })),
  ...QUESTION_BANK_1000.map((q, i) => ({ id: `bk${i}`, text: q.text, category: q.category, difficulty: q.difficulty, answer: q.explanation, topics: q.companies, region: q.region })),
];
const UNIQUE_CATEGORIES = ["All", ...new Set(ALL_QUESTIONS.map(q => q.category))].slice(0, 15);
const UNIQUE_DIFFICULTIES = ["All", ...new Set(ALL_QUESTIONS.map(q => q.difficulty))];

function QuizIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
    </svg>
  );
}

function ResourcesContent() {
  const { user: fbUser, getIdToken } = useFirebaseAuth();
  const isGuest = fbUser?.isGuest ?? true;
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get("tab") || "question-bank";
  const [filterCat, setFilterCat] = useState("All");
  const [filterDiff, setFilterDiff] = useState("All");
  const [filterRegion, setFilterRegion] = useState("All");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(0);
  const perPage = 12;

  // ── Plan gating (same source of truth as self-test / dashboard) ──
  const [effectivePlan] = useState<PlanTier>(() => {
    if (typeof window === "undefined") return "free";
    try { let s: PlanTier = "free"; const r = localStorage.getItem("ib_subscription"); if (r) { const d = JSON.parse(r); if (d.status === "active" || d.status === "trialing") s = d.plan; } return getEffectivePlan(s); }
    catch { return "free"; }
  });
  const isPaid = effectivePlan !== "free";
  const [starUpsell, setStarUpsell] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);

  // Favorites — Pro/Premium feature, persisted per-user in Firestore.
  // localStorage remains a warm cache for instant paint; the server copy
  // is authoritative and survives new sessions/devices.
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem("ib_favorite_questions");
      return new Set(raw ? JSON.parse(raw) : []);
    } catch { return new Set(); }
  });

  // Load server-side stars once for paid users; merge (union) with local,
  // then push the merged set back so both stores agree.
  useEffect(() => {
    if (isGuest || !isPaid) return;
    let cancelled = false;
    (async () => {
      try {
        const tok = await getIdToken().catch(() => null);
        if (!tok) return;
        const res = await fetch("/api/users/starred-questions", { headers: { Authorization: `Bearer ${tok}` } });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const server = new Set<string>(data.starred || []);
        const local = new Set<string>(JSON.parse(localStorage.getItem("ib_favorite_questions") || "[]"));
        const merged = new Set([...server, ...local]);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot server reconcile
        setFavorites(merged);
        localStorage.setItem("ib_favorite_questions", JSON.stringify([...merged]));
        if (merged.size !== server.size) {
          await fetch("/api/users/starred-questions", {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
            body: JSON.stringify({ action: "set", starred: [...merged] }),
          }).catch(() => {});
        }
      } catch { /* offline — local cache stays */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest, isPaid]);

  const toggleFavorite = (id: string) => {
    if (!isPaid) { setStarUpsell(true); return; }
    const next = new Set(favorites);
    if (next.has(id)) next.delete(id); else next.add(id);
    setFavorites(next);
    localStorage.setItem("ib_favorite_questions", JSON.stringify([...next]));
    // Persist server-side (optimistic UI; failure keeps local cache only)
    getIdToken().then(tok => {
      if (!tok) return;
      return fetch("/api/users/starred-questions", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: "toggle", questionId: id }),
      });
    }).catch(() => { /* offline — local cache remains */ });
  };

  // Starred questions that can populate an MCQ quiz: only bank questions
  // (bk<i> ids map to QUESTION_BANK_1000; FINANCE_QUESTIONS are open-ended
  // and have no options/correctIndex, so they can't appear in a quiz).
  const quizCompatibleTexts = [...favorites]
    .filter(id => id.startsWith("bk"))
    .map(id => QUESTION_BANK_1000[parseInt(id.slice(2), 10)]?.text)
    .filter((t): t is string => !!t);

  const startCustomQuiz = () => {
    if (quizCompatibleTexts.length === 0) return;
    try { sessionStorage.setItem("ib_custom_quiz_texts", JSON.stringify(quizCompatibleTexts)); } catch {}
    router.push("/app/self-test?source=starred");
  };

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id); else next.add(id);
    setExpanded(next);
  };

  const filtered = ALL_QUESTIONS.filter(q => {
    if (starredOnly && !favorites.has(q.id)) return false;
    if (filterCat !== "All" && q.category !== filterCat) return false;
    if (filterDiff !== "All" && q.difficulty !== filterDiff) return false;
    if (filterRegion !== "All" && q.region !== filterRegion) return false;
    if (search) { const s = search.toLowerCase(); if (!q.text.toLowerCase().includes(s) && !q.answer.toLowerCase().includes(s)) return false; }
    return true;
  });

  const displayed = filtered.slice(page * perPage, (page + 1) * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-bold text-foreground">Resources</h1></div>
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
          <select value={filterRegion} onChange={e => { setFilterRegion(e.target.value); setPage(0); }} className="text-xs border border-border rounded-lg px-3 py-2">
            <option value="All">All Regions</option>
            <option value="North America">North America</option>
            <option value="Europe">Europe</option>
            <option value="UK">UK</option>
            <option value="Asia">Asia</option>
            <option value="Oceania">Oceania</option>
          </select>
          {/* Starred-only filter + custom quiz — Pro/Premium */}
          {!isGuest && (
            <>
              <button
                onClick={() => { if (!isPaid) { setStarUpsell(true); return; } setStarredOnly(v => !v); setPage(0); }}
                className={cn(
                  "text-xs border rounded-lg px-3 py-2 font-medium transition-colors flex items-center gap-1.5",
                  starredOnly ? "border-amber-400 bg-amber-50 text-amber-700" : "border-border text-muted-foreground hover:text-foreground",
                )}
                title={isPaid ? "Show only starred questions" : "Starred filtering is a Pro feature"}
              >
                ⭐ Starred only{!isPaid && " 🔒"}{isPaid && starredOnly ? ` (${favorites.size})` : ""}
              </button>
              {isPaid && (
                <button
                  onClick={startCustomQuiz}
                  disabled={quizCompatibleTexts.length === 0}
                  className={cn(
                    "text-xs rounded-lg px-3 py-2 font-semibold transition-colors",
                    quizCompatibleTexts.length > 0
                      ? "bg-primary text-white hover:opacity-90"
                      : "bg-muted text-muted-foreground cursor-not-allowed",
                  )}
                  title={quizCompatibleTexts.length > 0
                    ? `Start a quiz with your ${quizCompatibleTexts.length} starred quiz-bank questions`
                    : "Star quiz-bank questions first (open-ended questions can't appear in an MCQ quiz)"}
                >
                  🎯 Quiz from starred ({quizCompatibleTexts.length})
                </button>
              )}
            </>
          )}
          <span className="text-xs text-muted-foreground ml-auto">{filtered.length} questions</span>
        </div>

        {/* Star upsell for free users */}
        {starUpsell && !isPaid && (
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-xs text-amber-800">
              ⭐ Starring questions, the starred-only filter, and custom quizzes from your
              starred set are Pro/Premium features.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/app/subscription" className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg font-medium hover:opacity-90">Upgrade</Link>
              <button onClick={() => setStarUpsell(false)} className="text-xs text-amber-700 hover:underline">Dismiss</button>
            </div>
          </div>
        )}

        {/* Question list */}
        <div className="space-y-2">
          {displayed.map(q => (
            <div key={q.id} className="bg-white border border-border rounded-xl overflow-hidden hover:border-primary/20 transition-all">
              <div className="w-full flex items-start justify-between p-4">
                <button onClick={() => toggle(q.id)} className="flex-1 min-w-0 pr-4 text-left hover:bg-muted/20 transition-colors -m-4 p-4">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",
                      q.difficulty === "Analyst" ? "bg-green-50 text-green-600" : q.difficulty === "Associate" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600")}>{q.difficulty}</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.category}</span>
                    <span className="text-[10px] text-muted-foreground">{q.topics?.slice(0, 2).join(", ") || ""}</span>
                  </div>
                  <h4 className="font-medium text-sm text-foreground">{q.text}</h4>
                </button>
                <div className="flex items-center gap-1 shrink-0 mt-1">
                  {/* Star / Favorite button — Premium feature */}
                  {!isGuest && (
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(q.id); }}
                      className={cn(
                        "p-1 rounded transition-colors",
                        favorites.has(q.id)
                          ? "text-amber-500 hover:text-amber-600"
                          : "text-muted-foreground/30 hover:text-amber-400"
                      )}
                      title={favorites.has(q.id) ? "Remove from favorites" : "Add to favorites"}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill={favorites.has(q.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                      </svg>
                    </button>
                  )}
                  <button onClick={() => toggle(q.id)} className="p-1">
                    <ChevronDownIcon size={16} className={cn("text-muted-foreground hover:text-foreground transition-transform", expanded.has(q.id) && "rotate-180")} />
                  </button>
                </div>
              </div>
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
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold text-lg">Course Library</h3>
          <p className="text-sm text-muted-foreground">
            {COURSE_MODULES.length} modules with {COURSE_MODULES.reduce((s, m) => s + m.lessons.length, 0)} lessons — slide-by-slide Investment Banking Interview Guide content
          </p>
        </div>

        {/* Course module cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COURSE_MODULES.map((mod) => {
            const lessonCount = mod.lessons.length;
            const totalSlides = mod.lessons.reduce((s, l) => s + l.totalSlides, 0);
            const firstLesson = mod.lessons[0];

            return (
              <Link
                key={mod.moduleId}
                href={firstLesson
                  ? `/app/resources/courses/${encodeURIComponent(mod.moduleId)}/${encodeURIComponent(firstLesson.lessonId)}`
                  : "#"
                }
                className="bg-white border border-border rounded-xl p-5 hover:border-primary/30 hover:shadow-sm transition-all group cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                    <BookOpenIcon size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm mb-1 group-hover:text-primary transition-colors">
                      {mod.title}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-2">
                      {mod.description}
                    </p>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                      <span className="bg-muted px-2 py-0.5 rounded-full">
                        {lessonCount} lesson{lessonCount !== 1 ? "s" : ""}
                      </span>
                      <span className="bg-muted px-2 py-0.5 rounded-full">
                        {totalSlides} slide{totalSlides !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                  <span className="text-muted-foreground/30 group-hover:text-primary/50 transition-colors text-lg shrink-0">
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Real rebranded resource files from IB resources - rebranded/ */}
        <DownloadableResources />
      </div>
    )}
    {activeTab === "community" && <CommunityForum />}
    {activeTab === "jobs" && <InlineJobBoard />}
    {activeTab === "cv-templates" && <CvTemplateBrowser />}
    {activeTab === "research" && <ResearchToolkit />}
  </div>;
}

export default function ResourcesPage() {
  return <Suspense fallback={<div className="p-8 text-muted-foreground text-sm">Loading...</div>}><ResourcesContent/></Suspense>;
}

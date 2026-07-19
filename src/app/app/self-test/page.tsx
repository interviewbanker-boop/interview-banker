"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import { cn } from "@/lib/utils";
import { getEffectivePlan, type PlanTier } from "@/lib/plans";
import { QUIZ_BANK, QUIZ_CATEGORIES, QUIZ_REGIONS, getFilteredQuestions, type QuizMCQ } from "@/lib/quizBank";
import type { Region } from "@/lib/questionBank1000";
import { loadSettings } from "@/lib/plans";
import { ZapIcon } from "@/components/icons";

const DIFF_LABELS: Record<string, string> = { Easy: "Low Risk", Medium: "Medium Risk", Hard: "High Risk" };
const QUIZ_BANK_TEXT_INDEX: Map<string, QuizMCQ> = new Map(QUIZ_BANK.map(q => [q.text, q]));

interface Config { category: string; difficulty: string; region: Region; interviewerType: string; questionSource: string; numQuestions: number; timeLimit: number; }
interface QuizResult { id: string; date: string; category: string; difficulty: string; score: number; totalQuestions: number; correctAnswers: number; timeSpent: number; }
type View = "config" | "testing";

export default function SelfTestPage() {
  const [effectivePlan] = useState<PlanTier>(() => {
    if (typeof window === "undefined") return "free";
    try { let s: PlanTier = "free"; const r = localStorage.getItem("ib_subscription"); if (r) { const d = JSON.parse(r); if (d.status === "active" || d.status === "trialing") s = d.plan; } return getEffectivePlan(s); }
    catch { return "free"; }
  });
  const isFree = effectivePlan === "free";

  // ── Custom quiz from starred questions (Pro/Premium) ─────
  // Read via window.location (NOT useSearchParams — that would force a
  // Suspense boundary on this page). sessionStorage carries the selected
  // question texts from the Question Bank's "Quiz from starred" button.
  const [customQuizTexts, setCustomQuizTexts] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    const source = new URLSearchParams(window.location.search).get("source");
    if (source !== "starred") return [];
    try { const t = sessionStorage.getItem("ib_custom_quiz_texts"); return t ? JSON.parse(t) : []; } catch { return []; }
  });
  const isCustomQuiz = !isFree && customQuizTexts.length > 0;
  const customQuizPool = useMemo(() =>
    isCustomQuiz
      ? customQuizTexts.map(t => QUIZ_BANK_TEXT_INDEX.get(t)).filter((q): q is QuizMCQ => !!q)
      : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isCustomQuiz, customQuizTexts.length]);
  const clearCustomQuiz = () => {
    setCustomQuizTexts([]);
    try { sessionStorage.removeItem("ib_custom_quiz_texts"); } catch {}
    try { const u = new URL(window.location.href); u.searchParams.delete("source"); window.history.replaceState({}, "", u.toString()); } catch {}
  };


  const [view, setView] = useState<View>("config");
  // Pre-fill from saved interview preferences
  const savedPrefs = (() => {
    try { return loadSettings().preferences; } catch { return null; }
  })();
  // The "Default Difficulty" preference uses interview levels (Analyst/Associate/VP),
  // but the quiz bank uses Easy/Medium/Hard. Map between them so the saved preference
  // actually changes question selection here (previously "Associate"/"VP" matched zero
  // questions -> empty test).
  const LEVEL_TO_QUIZ_DIFF: Record<string, string> = { Analyst: "Easy", Associate: "Medium", VP: "Hard", Easy: "Easy", Medium: "Medium", Hard: "Hard" };
  const prefillDiff = savedPrefs?.difficulty ? (LEVEL_TO_QUIZ_DIFF[savedPrefs.difficulty] || "All") : "All";

  const [config, setConfig] = useState<Config>({ category: "All", difficulty: prefillDiff, region: "All" as Region, interviewerType: "Mixed", questionSource: "mixed", numQuestions: isFree ? 10 : 20, timeLimit: isFree ? 15 : 30 });
  const [questions, setQuestions] = useState<QuizMCQ[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [results, setResults] = useState<QuizResult[]>(() => {
    if (typeof window !== "undefined") { try { const s = localStorage.getItem("gank_self_test_results"); return s ? JSON.parse(s) : []; } catch {} }
    return [];
  });
  const [activeTab, setActiveTab] = useState<"test" | "history">("test");
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const answersRef = useRef<number[]>([]);
  const questionsRef = useRef<QuizMCQ[]>([]);

  useEffect(() => { if (typeof window !== "undefined") localStorage.setItem("gank_self_test_results", JSON.stringify(results)); }, [results]);

  // Keep refs in sync so the timer callback can access latest values
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { questionsRef.current = questions; }, [questions]);

  const finishTest = (fa: number[], timedOut?: boolean) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const qs = questionsRef.current;
    const correct = fa.filter((a, i) => a === qs[i]?.correctIndex).length;
    const score = qs.length > 0 ? Math.round((correct / qs.length) * 100) : 0;
    const r: QuizResult = { id: Date.now().toString(36), date: new Date().toISOString().split("T")[0], category: config.category || "All", difficulty: config.difficulty || "Mixed", score, totalQuestions: qs.length, correctAnswers: correct, timeSpent: timedOut ? config.timeLimit : config.timeLimit - Math.floor(timeLeft / 60) };
    setResults(p => [r, ...p].slice(0, 50));
    setView("config");
    setActiveTab("history");
  };

  useEffect(() => {
    if (view === "testing" && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(p => {
          if (p <= 1) { clearInterval(timerRef.current!); finishTest(answersRef.current, true); return 0; }
          return p - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, timeLeft]);

  const availableCount = useMemo(() => getFilteredQuestions(config.category, config.difficulty, config.region).length, [config.category, config.difficulty, config.region]);

  const startTest = () => {
    let pool: QuizMCQ[];
    if (isCustomQuiz) {
      pool = customQuizPool;
    } else {
      pool = getFilteredQuestions(config.category, config.difficulty, config.region);
      // Apply interviewer type filter
      if (config.interviewerType === "Technical") pool = pool.filter(q => q.category !== "Behavioral" && q.category !== "Recruiting");
      else if (config.interviewerType === "Behavioral") pool = pool.filter(q => q.category === "Behavioral" || q.category === "Recruiting");
      // Apply question source filter
      if (config.questionSource === "technical_only") pool = pool.filter(q => q.category !== "Behavioral" && q.category !== "Recruiting");
      else if (config.questionSource === "behavioral") pool = pool.filter(q => q.category === "Behavioral" || q.category === "Recruiting");
    }
    if (pool.length === 0) { alert("No questions match your selection. Try broader criteria or star more quiz-bank questions."); return; }
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
    const count = isCustomQuiz ? shuffled.length : Math.min(config.numQuestions, shuffled.length);
    const selected = shuffled.slice(0, count);
    setQuestions(selected);
    questionsRef.current = selected;
    setCurrentIdx(0); setAnswers(new Array(selected.length).fill(-1)); answersRef.current = new Array(selected.length).fill(-1);
    setTimeLeft(isCustomQuiz ? Math.ceil(selected.length * 0.75) * 60 : config.timeLimit * 60); setView("testing");
  };

  const answerQuestion = (i: number) => {
    const na = [...answersRef.current]; na[currentIdx] = i; setAnswers(na); answersRef.current = na;
    if (currentIdx < questions.length - 1) setTimeout(() => setCurrentIdx(currentIdx + 1), 300);
    else finishTest(na);
  };

  const getScoreColor = (s: number) => s >= 80 ? "text-green-600" : s >= 60 ? "text-amber-600" : "text-red-600";
  const avgScore = results.length > 0 ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length) : 0;
  const bestScore = results.length > 0 ? Math.max(...results.map(r => r.score)) : 0;

  if (view === "testing") {
    const q = questions[currentIdx]; const m = Math.floor(timeLeft / 60); const s = timeLeft % 60; const answered = answers[currentIdx] !== -1;
    return (
      <div className="max-w-2xl space-y-5">
        <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">Question {currentIdx + 1} of {questions.length}</span><div className={cn("flex items-center gap-2 font-mono text-lg font-bold px-4 py-2 rounded-xl", timeLeft < 60 ? "bg-red-50 text-red-600 animate-pulse" : "bg-muted text-foreground")}>⏱ {m}:{String(s).padStart(2, "0")}</div></div>
        <div className="w-full bg-muted rounded-full h-1.5"><div className="bg-primary h-1.5 rounded-full transition-all duration-300" style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} /></div>
        <div className="bg-white border border-border rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-2 flex-wrap"><span className="text-[10px] font-medium bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.category}</span><span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full", q.difficulty === "Easy" ? "bg-green-50 text-green-600" : q.difficulty === "Medium" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600")}>{DIFF_LABELS[q.difficulty] || q.difficulty}</span></div>
          <h3 className="text-lg font-semibold text-foreground mb-6 leading-relaxed">{q.text}</h3>
          <div className="space-y-2.5">{q.options.map((opt, i) => { const isCorrect = i === q.correctIndex; const isSelected = answers[currentIdx] === i;
            return (<button key={i} onClick={() => !answered && answerQuestion(i)} disabled={answered} className={cn("w-full p-3.5 text-left rounded-xl border-2 transition-all text-sm", !answered && "hover:border-primary/40 hover:bg-primary/[0.02] cursor-pointer border-border", answered && isCorrect && "border-green-500 bg-green-50", answered && isSelected && !isCorrect && "border-red-400 bg-red-50")}><span className="font-medium">{String.fromCharCode(65 + i)}.</span> {opt}{answered && isCorrect && <span className="ml-2 text-green-600 font-bold"> ✓</span>}{answered && isSelected && !isCorrect && <span className="ml-2 text-red-500 font-bold"> ✗</span>}</button>);
          })}</div>
          {answered && (<div className={cn("mt-5 p-4 rounded-xl text-sm", answers[currentIdx] === q.correctIndex ? "bg-green-50 border border-green-200 text-green-800" : "bg-red-50 border border-red-200 text-red-800")}><div className="font-semibold mb-1">{answers[currentIdx] === q.correctIndex ? "✅ Correct!" : "❌ Incorrect"}</div><p className="text-xs opacity-80 leading-relaxed">{q.explanation}</p></div>)}
        </div>
        <div className="flex gap-3"><button onClick={() => finishTest(answers)} className="flex-1 border border-red-200 text-red-600 py-3 rounded-xl font-medium text-sm hover:bg-red-50 transition-colors">End Test</button>{answered && currentIdx < questions.length - 1 && <button onClick={() => setCurrentIdx(currentIdx + 1)} className="flex-1 bg-primary text-white py-3 rounded-xl font-medium text-sm hover:opacity-90 transition-opacity">Next Question →</button>}</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground flex items-center gap-2">Finance Quiz{isFree && <span className="text-[10px] bg-muted text-muted-foreground px-2 py-0.5 rounded-full font-normal">Free</span>}</h1><p className="text-sm text-muted-foreground mt-1"><strong>{QUIZ_BANK.length.toLocaleString()}</strong> questions across {QUIZ_CATEGORIES.length - 1} categories. {isFree ? "Free users get up to 20 questions. Pro/Premium unlock full customization." : "Full customization unlocked."}</p></div>
      <div className="flex gap-1 bg-muted/50 rounded-xl p-1 w-fit"><button onClick={() => setActiveTab("test")} className={cn("px-5 py-2 rounded-lg text-sm font-medium transition-colors", activeTab === "test" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>Take Test</button><button onClick={() => setActiveTab("history")} className={cn("px-5 py-2 rounded-lg text-sm font-medium transition-colors", activeTab === "history" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>History ({results.length})</button></div>
      {activeTab === "test" && (<>
        {isCustomQuiz && (
          <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <p className="text-xs text-amber-800">
              ⭐ <strong>Custom quiz from your starred questions</strong> — {customQuizPool.length} of your {customQuizTexts.length} starred questions matched the quiz bank.
              {customQuizPool.length === 0 && " None are quiz-compatible — star some quiz-bank questions and try again."}
              {" "}Category/difficulty filters below are ignored in this mode.
            </p>
            <button onClick={clearCustomQuiz} className="text-xs text-amber-700 hover:underline shrink-0 ml-3">Use full bank instead</button>
          </div>
        )}
        <div className="grid grid-cols-3 gap-4">{[{ label: "Tests Done", value: results.length, color: "text-blue-600" }, { label: "Average Score", value: `${avgScore}%`, color: getScoreColor(avgScore) }, { label: "Best Score", value: `${bestScore}%`, color: getScoreColor(bestScore) }].map(st => (<div key={st.label} className="bg-white border border-border rounded-xl p-4 text-center"><div className={`text-2xl font-bold ${st.color}`}>{st.value}</div><div className="text-xs text-muted-foreground mt-1">{st.label}</div></div>))}</div>
        <div className="bg-white border border-border rounded-2xl p-6 space-y-6">
          <h2 className="font-semibold text-lg">Test Configuration</h2>
          {isFree && <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">Free tier: up to 20 questions, 30-min limit. <span className="font-medium">Upgrade to Pro/Premium for unlimited customization.</span></div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Category</label><select value={config.category} onChange={e => setConfig({ ...config, category: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white">{QUIZ_CATEGORIES.map(c => <option key={c} value={c}>{c} {c !== "All" ? `(${getFilteredQuestions(c, config.difficulty, config.region).length})` : ""}</option>)}</select></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Region</label><select value={config.region} onChange={e => setConfig({ ...config, region: e.target.value as Region })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white">{QUIZ_REGIONS.map(r => <option key={r} value={r}>{r === "All" ? "All Regions" : r}</option>)}</select></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Difficulty {isFree && <span className="text-amber-600 ml-1">(Pro/Premium)</span>}</label><div className="flex gap-1">{["All", "Easy", "Medium", "Hard"].map(d => (<button key={d} onClick={() => !isFree && setConfig({ ...config, difficulty: d })} disabled={isFree && d !== "All"} className={cn("flex-1 py-2 rounded-lg text-xs font-medium transition-colors", config.difficulty === d ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent", isFree && d !== "All" && "opacity-40 cursor-not-allowed")}>{d === "All" ? "All" : DIFF_LABELS[d] || d}</button>))}</div></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Interviewer Type</label><select value={config.interviewerType} onChange={e => setConfig({ ...config, interviewerType: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"><option value="Mixed">Mixed</option><option value="Technical">Technical</option><option value="Behavioral">Behavioral</option></select></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Question Source</label><select value={config.questionSource} onChange={e => setConfig({ ...config, questionSource: e.target.value })} className="w-full border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"><option value="mixed">Mixed (All Topics)</option><option value="technical_only">Technical Only</option><option value="behavioral">Behavioral Only</option><option value="new">New Questions</option><option value="weak">Weak Areas</option></select></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Questions: <span className="text-foreground">{config.numQuestions}</span>{isFree && <span className="text-muted-foreground ml-1">(max 20)</span>}</label><input type="range" min={5} max={isFree ? 20 : 100} step={5} value={config.numQuestions} onChange={e => setConfig({ ...config, numQuestions: Number(e.target.value) })} className="w-full accent-primary" /><div className="flex justify-between text-[10px] text-muted-foreground mt-1"><span>5</span><span>{isFree ? 20 : 100}</span></div></div>
            <div><label className="text-xs font-semibold text-muted-foreground block mb-2">Time Limit: <span className="text-foreground">{config.timeLimit} min</span>{isFree && <span className="text-muted-foreground ml-1">(max 30)</span>}</label><input type="range" min={5} max={isFree ? 30 : 120} step={5} value={config.timeLimit} onChange={e => setConfig({ ...config, timeLimit: Number(e.target.value) })} className="w-full accent-primary" /><div className="flex justify-between text-[10px] text-muted-foreground mt-1"><span>5 min</span><span>{isFree ? "30 min" : "120 min"}</span></div></div>
          </div>
          <button onClick={startTest} className="w-full bg-gray-900 text-white py-4 rounded-2xl font-bold text-lg hover:bg-gray-800 active:scale-[0.99] transition-all flex items-center justify-center gap-3"><ZapIcon size={22} />Start Test ({Math.min(config.numQuestions, availableCount)} questions · {config.timeLimit} min)</button>
          <p className="text-center text-[10px] text-muted-foreground">{availableCount} questions match your filters · {isFree ? "Upgrade to Pro for custom difficulty and longer tests" : "Full customization unlocked"}</p>
        </div>
      </>)}
      {activeTab === "history" && (<div className="space-y-4">{results.length === 0 ? <div className="bg-white border border-border rounded-2xl p-12 text-center text-muted-foreground text-sm">No tests completed yet. Take your first quiz above!</div> : <div className="bg-white border border-border rounded-2xl overflow-hidden"><table className="w-full text-sm"><thead><tr className="bg-muted/30 border-b border-border">{["Date", "Category", "Difficulty", "Score", "Correct", "Time"].map(h => <th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground">{h}</th>)}</tr></thead><tbody>{results.map(r => <tr key={r.id} className="border-b border-border hover:bg-muted/10 transition-colors"><td className="p-3 text-xs">{r.date}</td><td className="p-3 text-xs font-medium">{r.category}</td><td className="p-3"><span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full", r.difficulty === "Easy" || r.difficulty === "Analyst" ? "bg-green-50 text-green-600" : r.difficulty === "Medium" || r.difficulty === "Associate" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600")}>{DIFF_LABELS[r.difficulty] || r.difficulty}</span></td><td className="p-3"><span className={`text-sm font-bold ${getScoreColor(r.score)}`}>{r.score}%</span></td><td className="p-3 text-xs text-muted-foreground">{r.correctAnswers}/{r.totalQuestions}</td><td className="p-3 text-xs text-muted-foreground">{r.timeSpent} min</td></tr>)}</tbody></table></div>}{results.length > 0 && <button onClick={() => { if (confirm("Clear all test history?")) setResults([]); }} className="text-xs text-muted-foreground hover:text-red-500 transition-colors">Clear History</button>}</div>)}
    </div>
  );
}

"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { getEffectivePlan } from "@/lib/plans";
import AssistantLiveCoach from "@/components/AssistantLiveCoach";

// ── Types ────────────────────────────────────────────────

interface SessionListItem {
  sessionId: string;
  company: string;
  stage: string;
  startedAt: number;
  endedAt: number | null;
  streamsUsed: string;
  summaryStatus: string;
  createdAt: number;
  summary?: {
    overallScore: number;
    strengths: string[];
    weaknesses: string[];
    improvementSuggestions: string[];
    generatedAt: number;
    retryCount: number;
  } | null;
  transcriptCount?: number;
  qaPairCount?: number;
}

interface SessionDetail extends SessionListItem {
  transcriptLines: Array<{ speaker: string; text: string; isQuestion: boolean; sequenceIndex: number }>;
  qaPairs: Array<{
    questionText: string;
    modelAnswerText: string;
    candidateAnswerText: string | null;
    score: number | null;
    scoreRationale: string | null;
  }>;
}

// ── Main Page ────────────────────────────────────────────

function AIAssistantContent() {
  const { user: fbUser, getIdToken, loading: authLoading } = useFirebaseAuth();
  const searchParams = useSearchParams();
  const isGuest = fbUser?.isGuest ?? true;

  const [effectivePlan, setEffectivePlan] = useState<string>("free");
  const [devOverride, setDevOverride] = useState<string | null>(null);
  useEffect(() => {
    setEffectivePlan(getEffectivePlan());
    // Show dev override badge if active (dev mode only)
    if (process.env.NODE_ENV === "development") {
      try { setDevOverride(localStorage.getItem("ib_dev_plan_override")); } catch {}
    }
  }, [fbUser]);
  const isFreePlan = effectivePlan === "free";
  const IS_DEV = process.env.NODE_ENV === "development";

  const prefilledCompany = searchParams.get("company") || "";
  const prefilledStage = searchParams.get("stage") || "";

  const [activeMode, setActiveMode] = useState<"configure" | "live-coach" | "history">(
    prefilledCompany ? "live-coach" : "configure"
  );
  const [company, setCompany] = useState(prefilledCompany);
  const [stage, setStage] = useState(prefilledStage);

  // Session history from Firestore
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [retryingSummary, setRetryingSummary] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<Record<string, string>>({});

  const fetchSessions = useCallback(async () => {
    if (!fbUser || fbUser.isGuest) return;
    setSessionsLoading(true);
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch("/api/assistant-sessions?limit=50", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch (e) {
      console.warn("[ai-assistant] Failed to load sessions:", e instanceof Error ? e.message : String(e));
    } finally {
      setSessionsLoading(false);
    }
  }, [fbUser, getIdToken]);

  const fetchSessionDetail = useCallback(async (sessionId: string) => {
    setDetailLoading(true);
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch(`/api/assistant-sessions/${sessionId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedSession({
          sessionId: data.session.sessionId,
          company: data.session.company,
          stage: data.session.stage,
          startedAt: data.session.startedAt,
          endedAt: data.session.endedAt,
          streamsUsed: data.session.streamsUsed,
          summaryStatus: data.session.summaryStatus,
          createdAt: data.session.createdAt,
          summary: data.summary,
          transcriptLines: (data.transcriptLines || []).map((l: { speaker: string; text: string; sequenceIndex: number }) => ({
            speaker: l.speaker,
            text: l.text,
            isQuestion: detectQuestionSimple(l.text),
            sequenceIndex: l.sequenceIndex,
          })),
          qaPairs: data.qaPairs || [],
        });
      }
    } catch (e) {
      console.warn("[ai-assistant] Failed to load session detail:", e instanceof Error ? e.message : String(e));
    } finally {
      setDetailLoading(false);
    }
  }, [getIdToken]);

  const retrySummary = useCallback(async (sessionId: string) => {
    setRetryingSummary(sessionId);
    setRetryError(prev => { const n = { ...prev }; delete n[sessionId]; return n; });
    try {
      const token = await getIdToken().catch(() => null);
      const res = await fetch(`/api/assistant-sessions/${sessionId}/summary`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        // Refresh session list and detail
        await fetchSessions();
        if (selectedSession?.sessionId === sessionId) {
          await fetchSessionDetail(sessionId);
        }
      } else {
        // Surface WHY it failed instead of silently doing nothing.
        const body = await res.json().catch(() => ({}));
        const msg = res.status === 429
          ? (body?.error || "Too many requests — wait a moment and try again.")
          : (body?.error || `Summary failed (HTTP ${res.status}).`);
        console.warn("[ai-assistant] Retry summary non-ok:", res.status, body);
        setRetryError(prev => ({ ...prev, [sessionId]: msg }));
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.warn("[ai-assistant] Retry summary failed:", msg);
      setRetryError(prev => ({ ...prev, [sessionId]: "Network error — please try again." }));
    } finally {
      setRetryingSummary(null);
    }
  }, [getIdToken, fetchSessions, fetchSessionDetail, selectedSession]);

  // Load sessions when switching to history tab
  useEffect(() => {
    if (activeMode === "history" && !isGuest) {
      fetchSessions();
    }
  }, [activeMode, isGuest, fetchSessions]);

  const launchLiveCoach = () => {
    setActiveMode("live-coach");
  };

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
        <h2 className="text-xl font-bold mb-2">AI Interview Assistant</h2>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">Sign in to access AI-powered interview practice with real-time coaching.</p>
        <Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Sign In to Get Started</Link>
      </div>
    );
  }

  if (isFreePlan && activeMode === "live-coach") {
    return (
      <div className="text-center py-12 space-y-6">
        <div className="text-5xl mb-4">🔒</div>
        <h2 className="text-2xl font-bold text-foreground">Live Coach — Pro Feature</h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Real-time AI coaching with live transcription, instant hints, and automated notes is available on Pro and Premium plans.
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => setActiveMode("configure")} className="border border-border px-6 py-3 rounded-xl text-sm font-medium hover:bg-accent">← Back to Config</button>
          <Link href="/app/subscription" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Upgrade to Pro →</Link>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(activeMode === "live-coach" ? "max-w-full h-[calc(100vh-6rem)] flex flex-col" : "max-w-3xl space-y-6")}>
      {activeMode !== "live-coach" && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Interview Assistant</h1>
            <p className="text-sm text-muted-foreground mt-1">Launch Live Coach for real-time help during interviews and review your past sessions</p>
            {!isFreePlan && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                ⚡ AI usage is limited by your plan hours. Pro: 5 hrs/month · Premium: 20 hrs/month. Each session consumes real AI processing costs — use thoughtfully.
              </p>
            )}
            {IS_DEV && devOverride && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-1">
                🔧 Dev Override Active: <strong>{devOverride}</strong> plan. <button onClick={() => { localStorage.removeItem("ib_dev_plan_override"); localStorage.removeItem("ib_subscription"); window.location.reload(); }} className="underline hover:no-underline">Clear override</button>
              </p>
            )}
          </div>

          {/* Mode tabs */}
          <div className="flex gap-1 bg-muted/50 rounded-xl p-1 w-fit">
            {[
              { key: "configure", label: "New Session" },
              { key: "live-coach", label: "🎙 Live Coach" },
              { key: "history", label: "Session History" },
            ].map(t => (
              <button
                key={t.key}
                onClick={() => { setActiveMode(t.key as typeof activeMode); if (t.key === "history") fetchSessions(); }}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                  activeMode === t.key ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Live Coach mode */}
      {activeMode === "live-coach" && (
        <div className="flex flex-col h-full">
          <div className="flex items-center gap-3 mb-2 flex-shrink-0">
            <button
              onClick={() => setActiveMode("history")}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              ← Back to Assistant
            </button>
            <span className="text-xs text-muted-foreground">|</span>
            <span className="text-xs font-medium text-foreground">🎙 Live Coach — Real-Time Interview Assistance</span>
          </div>
          <div className="flex-1 border border-border rounded-2xl overflow-hidden bg-white">
            <AssistantLiveCoach company={company} stage={stage} onBack={() => setActiveMode("configure")} />
          </div>
        </div>
      )}

      {/* Configure mode */}
      {activeMode === "configure" && (
        <div className="bg-white border border-border rounded-2xl p-6 space-y-4 animate-fade-in">
          <h2 className="font-semibold text-lg">Configure Session</h2>
          <p className="text-sm text-muted-foreground">
            Pick your interview stage and target company, then launch directly into the Live Coach for real-time AI-powered practice.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Interview Stage</label>
              <select value={stage} onChange={e => setStage(e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-white">
                <option value="">General practice</option>
                <option value="Phone Screen">Phone Screen</option>
                <option value="First Round">First Round</option>
                <option value="Second Round">Second Round</option>
                <option value="Superday">Superday / Final Round</option>
                <option value="Technical Round">Technical Round</option>
                <option value="Case Study">Case Study / Modeling Test</option>
                <option value="HR Round">HR / Behavioral Round</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Target Company</label>
              <select value={company} onChange={e => setCompany(e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-white">
                <option value="">General</option>
                {["Goldman Sachs","JPMorgan","Morgan Stanley","Evercore","Lazard","Blackstone","KKR","Citadel","Bank of America","Barclays","Credit Suisse","Deutsche Bank","UBS","Moelis & Company","Centerview Partners","PJT Partners","Rothschild & Co","Perella Weinberg","Jefferies","Houlihan Lokey","Lincoln International","William Blair","Raymond James","Stifel","BMO Capital Markets","RBC Capital Markets","Cowen","Piper Sandler","Greenhill","Guggenheim"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <button
            onClick={launchLiveCoach}
            className="w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            🎙 Launch Live Coach
          </button>
          <p className="text-xs text-muted-foreground text-center">
            Live Coach opens with real-time transcription, AI hints, and answer scoring. Select tab audio and/or microphone inside.
          </p>
        </div>
      )}

      {/* History mode */}
      {activeMode === "history" && (
        <div className="space-y-3">
          <h2 className="font-semibold text-lg">Session History ({sessions.length})</h2>

          {sessionsLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              <span className="ml-3 text-sm text-muted-foreground">Loading sessions…</span>
            </div>
          )}

          {!sessionsLoading && sessions.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm bg-white border border-border rounded-2xl">
              No sessions yet. Start a new session with the Live Coach above.
            </div>
          )}

          {!sessionsLoading && sessions.map(s => {
            const durationSec = s.endedAt ? Math.round((s.endedAt - s.startedAt) / 1000) : 0;
            const score = s.summary?.overallScore;
            const isSelected = selectedSession?.sessionId === s.sessionId;

            return (
              <div key={s.sessionId} className="bg-white border border-border rounded-xl p-5 animate-fade-up">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold">🎙 Assistant Session</h4>
                      <span className={cn("text-[9px] font-medium px-2 py-0.5 rounded-full",
                        s.summaryStatus === "completed" ? "bg-emerald-100 text-emerald-700" :
                        s.summaryStatus === "failed" ? "bg-red-100 text-red-700" :
                        s.summaryStatus === "insufficient" ? "bg-muted text-muted-foreground" :
                        "bg-amber-100 text-amber-700"
                      )}>
                        {s.summaryStatus === "completed" ? "✓ Complete" :
                         s.summaryStatus === "failed" ? "✗ Failed" :
                         s.summaryStatus === "insufficient" ? "— Not enough content" :
                         "○ Pending"}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(s.createdAt).toLocaleString()} · {s.streamsUsed === "both" ? "Tab + Mic" : s.streamsUsed === "tab" ? "Tab audio" : "Microphone"} · {Math.floor(durationSec / 60)}m {durationSec % 60}s
                      {s.company && ` · ${s.company}`}
                    </div>
                  </div>
                  {score !== undefined && score !== null && (
                    <div className="text-right">
                      <div className={cn("text-lg font-bold", score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600")}>{score}%</div>
                      <div className="text-[10px] text-muted-foreground">score</div>
                    </div>
                  )}
                </div>

                {/* Generate/retry summary — show whenever there is no completed
                    summary yet (failed OR stuck at "pending", e.g. a session that
                    ended before its summary was generated), not only "failed". */}
                {!s.summary && s.summaryStatus !== "completed" && s.summaryStatus !== "insufficient" && (
                  <div className="mt-2">
                    <button
                      onClick={() => retrySummary(s.sessionId)}
                      disabled={retryingSummary === s.sessionId}
                      className="text-xs text-primary font-medium hover:underline disabled:opacity-50"
                    >
                      {retryingSummary === s.sessionId
                        ? "Generating…"
                        : s.summaryStatus === "failed" ? "🔄 Retry Summary" : "🔄 Generate Summary"}
                    </button>
                    {retryError[s.sessionId] && (
                      <p className="text-xs text-red-600 mt-1">{retryError[s.sessionId]}</p>
                    )}
                  </div>
                )}
                {s.summaryStatus === "insufficient" && (
                  <p className="mt-2 text-xs text-muted-foreground">Not enough content in this session to generate a summary.</p>
                )}

                {/* Quick summary preview */}
                {s.summary && s.summaryStatus === "completed" && (
                  <div className="mt-3 p-3 bg-primary/5 border border-primary/10 rounded-lg">
                    <div className="text-[10px] font-semibold text-primary uppercase tracking-wide mb-1">🤖 AI Summary</div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      {s.summary.strengths.slice(0, 2).map((str, i) => (
                        <div key={i}>✅ {str}</div>
                      ))}
                      {s.summary.weaknesses.slice(0, 2).map((w, i) => (
                        <div key={i}>⚠️ {w}</div>
                      ))}
                    </div>
                  </div>
                )}

                {/* View detail toggle */}
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => isSelected ? setSelectedSession(null) : fetchSessionDetail(s.sessionId)}
                    className="text-xs text-primary font-medium hover:underline"
                  >
                    {isSelected ? "Hide Details" : "View Details"}
                  </button>
                </div>

                {/* Session detail */}
                {isSelected && selectedSession && detailLoading && (
                  <div className="mt-3 flex items-center justify-center py-6">
                    <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  </div>
                )}
                {isSelected && selectedSession && !detailLoading && (
                  <div className="mt-3 space-y-3">
                    {/* Full transcript */}
                    {selectedSession.transcriptLines.length > 0 && (
                      <div className="p-3 bg-muted/30 rounded-lg max-h-48 overflow-y-auto">
                        {selectedSession.transcriptLines.map((l, j) => (
                          <div key={j} className={cn("text-xs py-0.5", l.isQuestion ? "text-amber-700 font-medium" : "text-muted-foreground")}>
                            <span className={cn("font-semibold", l.speaker === "Interviewer" ? "text-blue-600" : "text-emerald-600")}>{l.speaker}:</span> {l.text}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* QA Pairs with scores */}
                    {selectedSession.qaPairs.length > 0 && (
                      <details className="text-xs" open>
                        <summary className="cursor-pointer text-primary font-medium">
                          Question-Answer Pairs ({selectedSession.qaPairs.length})
                        </summary>
                        <div className="mt-2 space-y-2">
                          {selectedSession.qaPairs.map((qa, k) => (
                            <div key={k} className="bg-muted/20 rounded-lg px-3 py-2">
                              <div className="font-medium text-foreground">Q: {qa.questionText}</div>
                              <div className="text-muted-foreground mt-1">💡 {qa.modelAnswerText.slice(0, 150)}{qa.modelAnswerText.length > 150 ? "…" : ""}</div>
                              {qa.candidateAnswerText && (
                                <div className="text-emerald-700 mt-1">🗣 {qa.candidateAnswerText.slice(0, 150)}{qa.candidateAnswerText.length > 150 ? "…" : ""}</div>
                              )}
                              {qa.score !== null && (
                                <div className={cn("font-bold mt-1", qa.score >= 80 ? "text-emerald-600" : qa.score >= 60 ? "text-amber-600" : "text-red-600")}>
                                  Score: {qa.score}/100
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </details>
                    )}

                    {/* Full summary */}
                    {selectedSession.summary && (
                      <details className="text-xs" open>
                        <summary className="cursor-pointer text-primary font-medium">Full AI Assessment</summary>
                        <div className="mt-2 space-y-2">
                          {selectedSession.summary.strengths.length > 0 && (
                            <div className="bg-emerald-50/50 rounded-lg px-3 py-2">
                              <div className="font-semibold text-emerald-600 mb-1">Strengths</div>
                              {selectedSession.summary.strengths.map((s, i) => <div key={i}>✅ {s}</div>)}
                            </div>
                          )}
                          {selectedSession.summary.weaknesses.length > 0 && (
                            <div className="bg-amber-50/50 rounded-lg px-3 py-2">
                              <div className="font-semibold text-amber-600 mb-1">Areas to Improve</div>
                              {selectedSession.summary.weaknesses.map((w, i) => <div key={i}>⚠️ {w}</div>)}
                            </div>
                          )}
                          {selectedSession.summary.improvementSuggestions.length > 0 && (
                            <div className="bg-blue-50/50 rounded-lg px-3 py-2">
                              <div className="font-semibold text-blue-600 mb-1">Suggestions</div>
                              {selectedSession.summary.improvementSuggestions.map((s, i) => <div key={i}>💡 {s}</div>)}
                            </div>
                          )}
                        </div>
                      </details>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────

function detectQuestionSimple(text: string): boolean {
  const t = text.trim().toLowerCase();
  if (!t || t.length < 8) return false;
  if (t.endsWith("?")) return true;
  const starters = ["what", "how", "why", "when", "where", "who", "tell me", "walk me", "describe", "explain"];
  if (starters.some(s => t.startsWith(s))) return true;
  return false;
}

// ── Page Export ──────────────────────────────────────────

export default function AIAssistantPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading...</div>
      </div>
    }>
      <AIAssistantContent />
    </Suspense>
  );
}

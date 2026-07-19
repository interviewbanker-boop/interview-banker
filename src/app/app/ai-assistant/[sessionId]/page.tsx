"use client";

import { useState, useEffect, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import Link from "next/link";

interface SessionData {
  session: {
    sessionId: string;
    company: string;
    stage: string;
    startedAt: number;
    endedAt: number | null;
    streamsUsed: string;
    summaryStatus: string;
    createdAt: number;
  };
  transcriptLines: Array<{
    speaker: string;
    text: string;
    startMs: number;
    endMs: number;
    sequenceIndex: number;
  }>;
  qaPairs: Array<{
    questionText: string;
    modelAnswerText: string;
    candidateAnswerText: string | null;
    score: number | null;
    scoreRationale: string | null;
  }>;
  summary: {
    overallScore: number;
    strengths: string[];
    weaknesses: string[];
    improvementSuggestions: string[];
    generatedAt: number;
    retryCount: number;
  } | null;
}

function SessionDetailContent() {
  const { getIdToken } = useFirebaseAuth();
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [data, setData] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryError, setRetryError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSession() {
      if (!sessionId) return;
      setLoading(true);
      try {
        const token = await getIdToken().catch(() => null);
        const res = await fetch(`/api/assistant-sessions/${sessionId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          setData(await res.json());
        } else {
          setError(res.status === 404 ? "Session not found" : "Failed to load session");
        }
      } catch {
        setError("Failed to load session");
      } finally {
        setLoading(false);
      }
    }
    fetchSession();
  }, [sessionId, getIdToken]);

  async function retrySummary() {
    if (!sessionId) return;
    setRetrying(true);
    setRetryError(null);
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
        // Re-fetch session data
        const token2 = await getIdToken().catch(() => null);
        const detailRes = await fetch(`/api/assistant-sessions/${sessionId}`, {
          headers: token2 ? { Authorization: `Bearer ${token2}` } : {},
        });
        if (detailRes.ok) setData(await detailRes.json());
      } else {
        // Surface the reason instead of silently doing nothing.
        const body = await res.json().catch(() => ({}));
        console.warn("[ai-assistant] summary non-ok:", res.status, body);
        setRetryError(body?.error || `Summary failed (HTTP ${res.status}). Please try again.`);
      }
    } catch (e) {
      setRetryError(e instanceof Error ? `Summary failed: ${e.message}` : "Summary failed — please try again.");
    } finally {
      setRetrying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-muted-foreground">{error || "Session not found"}</p>
        <Link href="/app/ai-assistant" className="text-primary text-sm hover:underline">← Back to AI Assistant</Link>
      </div>
    );
  }

  const { session, transcriptLines, qaPairs, summary } = data;
  const durationSec = session.endedAt ? Math.round((session.endedAt - session.startedAt) / 1000) : 0;

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <button onClick={() => router.push("/app/ai-assistant")} className="text-sm text-muted-foreground hover:text-foreground transition-colors">← Back to AI Assistant</button>
        <div className="flex items-center justify-between mt-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">Session Detail</h1>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(session.createdAt).toLocaleString()} · {session.streamsUsed === "both" ? "Tab + Mic" : session.streamsUsed === "tab" ? "Tab audio" : "Microphone"} · {Math.floor(durationSec / 60)}m {durationSec % 60}s
              {session.company && ` · ${session.company}`}
              {session.stage && ` · ${session.stage}`}
            </p>
          </div>
          <span className={cn("text-[10px] font-medium px-2.5 py-1 rounded-full",
            session.summaryStatus === "completed" ? "bg-emerald-100 text-emerald-700" :
            session.summaryStatus === "failed" ? "bg-red-100 text-red-700" :
            session.summaryStatus === "insufficient" ? "bg-muted text-muted-foreground" :
            "bg-amber-100 text-amber-700"
          )}>
            {session.summaryStatus === "completed" ? "✓ Summary Complete" :
             session.summaryStatus === "failed" ? "✗ Summary Failed" :
             session.summaryStatus === "insufficient" ? "— Not enough content" :
             "○ Summary Pending"}
          </span>
        </div>
      </div>

      {/* Score badge */}
      {summary && (
        <div className="flex justify-center">
          <div className={cn(
            "w-28 h-28 rounded-full flex flex-col items-center justify-center border-4",
            summary.overallScore >= 80 ? "border-emerald-500 bg-emerald-50" :
            summary.overallScore >= 60 ? "border-amber-500 bg-amber-50" :
            "border-red-500 bg-red-50"
          )}>
            <div className={cn("text-3xl font-bold",
              summary.overallScore >= 80 ? "text-emerald-600" :
              summary.overallScore >= 60 ? "text-amber-600" :
              "text-red-600"
            )}>{summary.overallScore}</div>
            <div className="text-[11px] text-muted-foreground">/100</div>
          </div>
        </div>
      )}

      {/* Insufficient-content notice (Part 3) — honest empty state, no button */}
      {session.summaryStatus === "insufficient" && !summary && (
        <div className="text-center p-5 rounded-xl bg-muted/40 border border-border">
          <div className="text-2xl mb-1">🫥</div>
          <p className="text-sm font-medium text-foreground">This session doesn&apos;t have enough content to generate a meaningful summary.</p>
          <p className="text-xs text-muted-foreground mt-1">It ended with too few questions and too little transcript to score.</p>
        </div>
      )}

      {/* Retry / generate summary (not shown for the insufficient state) */}
      {session.summaryStatus !== "insufficient" && (session.summaryStatus === "failed" || !summary) && (
        <div className="text-center">
          <button
            onClick={retrySummary}
            disabled={retrying}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {retrying ? "Generating…" : "🔄 Generate Summary"}
          </button>
          {retryError && <p className="text-sm text-red-600 mt-2">{retryError}</p>}
        </div>
      )}

      {/* Summary sections */}
      {summary && (
        <div className="space-y-3">
          {summary.strengths.length > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-emerald-700 mb-2">✅ Strengths</h3>
              <ul className="space-y-1.5">
                {summary.strengths.map((s, i) => <li key={i} className="text-sm text-emerald-800">• {s}</li>)}
              </ul>
            </div>
          )}
          {summary.weaknesses.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-amber-700 mb-2">⚠️ Areas to Improve</h3>
              <ul className="space-y-1.5">
                {summary.weaknesses.map((w, i) => <li key={i} className="text-sm text-amber-800">• {w}</li>)}
              </ul>
            </div>
          )}
          {summary.improvementSuggestions.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <h3 className="text-sm font-semibold text-blue-700 mb-2">💡 Improvement Suggestions</h3>
              <ul className="space-y-1.5">
                {summary.improvementSuggestions.map((s, i) => <li key={i} className="text-sm text-blue-800">• {s}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* QA Pairs with scores */}
      {qaPairs.length > 0 && (
        <div>
          <h2 className="font-semibold text-lg mb-3">Question-Answer Pairs ({qaPairs.length})</h2>
          <div className="space-y-3">
            {qaPairs.map((qa, i) => (
              <div key={i} className="bg-white border border-border rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-foreground mb-1">Q{i + 1}: {qa.questionText}</div>
                    <div className="text-xs text-muted-foreground mb-1"><span className="font-medium">💡 Model:</span> {qa.modelAnswerText}</div>
                    {qa.candidateAnswerText && (
                      <div className="text-xs text-emerald-700"><span className="font-medium">🗣 Your answer:</span> {qa.candidateAnswerText}</div>
                    )}
                    {qa.scoreRationale && (
                      <div className="text-xs text-muted-foreground mt-1 italic">{qa.scoreRationale.slice(0, 200)}{qa.scoreRationale.length > 200 ? "…" : ""}</div>
                    )}
                  </div>
                  {qa.score !== null && (
                    <div className={cn("text-2xl font-bold shrink-0",
                      qa.score >= 80 ? "text-emerald-600" : qa.score >= 60 ? "text-amber-600" : "text-red-600"
                    )}>
                      {qa.score}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full transcript */}
      {transcriptLines.length > 0 && (
        <div>
          <h2 className="font-semibold text-lg mb-3">Full Transcript ({transcriptLines.length} lines)</h2>
          <div className="bg-white border border-border rounded-xl p-4 max-h-96 overflow-y-auto space-y-0.5">
            {transcriptLines.map((l, i) => (
              <div key={i} className="text-xs py-0.5">
                <span className={cn("font-semibold", l.speaker === "Interviewer" ? "text-blue-600" : "text-emerald-600")}>{l.speaker}:</span>
                <span className="text-muted-foreground"> {l.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SessionDetailPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    }>
      <SessionDetailContent />
    </Suspense>
  );
}

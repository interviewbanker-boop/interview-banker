"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/useAuth";
import InterviewRecorder from "@/components/InterviewRecorder";
import LiveCoach from "@/components/LiveCoach";

interface InterviewSession {
  id: string; name: string; company: string; role: string; date: string; duration: string;
  transcript: string; questionCount: number; aiScore: number | null; aiFeedback: string;
  status: "recorded" | "reviewed"; savedToTracker: boolean; type?: string;
}

interface LiveCoachSession {
  id: string; type: string; date: string; language: string; viewMode: string;
  audioSource: string; stats: { utterances: number; questionsDetected: number; hintsGenerated: number; notesGenerated: number; startedAt: number; endedAt: number };
  transcript: Array<{ speaker: string; text: string; timestamp: number; isQuestion: boolean }>;
  hints: Array<{ question: string; answer: string }>;
  notes: Array<{ text: string; timestamp: number }>;
}

export default function AIAssistantPage() {
  const { user } = useAuth();
  const isGuest = user?.isGuest;
  const [activeMode, setActiveMode] = useState<"configure" | "recording" | "history" | "live-coach">("configure");
  const [sessionName, setSessionName] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [sessions, setSessions] = useState<InterviewSession[]>(() => {
    if (typeof window !== "undefined") { try { const s = localStorage.getItem("ib_interview_sessions"); return s ? JSON.parse(s) : []; } catch { return []; } }
    return [];
  });
  const [currentSession, setCurrentSession] = useState<InterviewSession | null>(null);
  const [showTranscript, setShowTranscript] = useState<string | null>(null);

  // Load live coach sessions for history
  const [liveSessions, setLiveSessions] = useState<LiveCoachSession[]>(() => {
    if (typeof window !== "undefined") { try { const s = localStorage.getItem("ib_live_coach_sessions"); return s ? JSON.parse(s) : []; } catch { return []; } }
    return [];
  });

  const saveSessions = (s: InterviewSession[]) => { setSessions(s); localStorage.setItem("ib_interview_sessions", JSON.stringify(s)); };

  const startSession = () => {
    if (!sessionName.trim()) return;
    const session: InterviewSession = {
      id: Date.now().toString(36), name: sessionName, company: company || "General", role: role || "Candidate",
      date: new Date().toISOString().split("T")[0], duration: "0 min", transcript: "", questionCount: 0,
      aiScore: null, aiFeedback: "", status: "recorded", savedToTracker: false, type: "recorded",
    };
    setCurrentSession(session);
    setActiveMode("recording");
  };

  const onTranscription = async (text: string, questionCount: number) => {
    if (!currentSession) return;
    const mins = Math.max(5, Math.floor(text.length / 200));
    const duration = `${mins} min`;

    const wordCount = text.split(" ").length;
    let aiScore = Math.min(95, Math.max(60, Math.floor(wordCount * 0.3) + 55));
    let aiFeedback = generateFeedback(text, aiScore);
    try {
      const res = await fetch("/api/interviews/feedback", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: text, question: currentSession.name, category: "technical", difficulty: "Analyst" }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.feedback) {
          aiScore = data.feedback.overallScore || aiScore;
          aiFeedback = data.feedback.detailedFeedback || aiFeedback;
        }
      }
    } catch { /* use fallback */ }

    const updated = {
      ...currentSession, transcript: text, questionCount,
      aiScore, aiFeedback, duration,
    };
    setCurrentSession(updated);
    const newSessions = [updated, ...sessions.filter(s => s.id !== updated.id)];
    saveSessions(newSessions);
    saveToTracker(updated);
  };

  const saveToTracker = (session: InterviewSession) => {
    if (session.savedToTracker) return;
    try {
      const existing = localStorage.getItem("ib_applications");
      const apps = existing ? JSON.parse(existing) : [];
      apps.unshift({
        id: "int_" + session.id, company: session.company, role: session.role, location: "",
        industry: "Investment Banking", status: "Interviewing", appliedDate: session.date,
        link: "", notes: `AI Score: ${session.aiScore}%. ${session.questionCount} questions.`, feedback: session.aiFeedback,
        completedDate: "", offerDetails: "", interviewRounds: 1, interviewStage: "Recorded Session", exams: [],
      });
      localStorage.setItem("ib_applications", JSON.stringify(apps));
      const updated = { ...session, savedToTracker: true };
      setCurrentSession(updated);
      saveSessions(sessions.map(s => s.id === session.id ? updated : s));
    } catch { /* ok */ }
  };

  const finishSession = () => {
    setActiveMode("history");
    setSessionName(""); setCompany(""); setRole("");
  };

  // Refresh live sessions when viewing history
  const refreshLiveSessions = () => {
    try {
      const s = localStorage.getItem("ib_live_coach_sessions");
      if (s) setLiveSessions(JSON.parse(s));
    } catch {}
  };

  if (isGuest) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-bold mb-2">AI Interview Assistant</h2>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">Sign in to record interviews, get AI feedback, and track your progress.</p>
        <Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Sign In to Get Started</Link>
      </div>
    );
  }

  return (
    <div className={cn(activeMode === "live-coach" ? "max-w-full h-[calc(100vh-6rem)] flex flex-col" : "max-w-3xl space-y-6")}>
      {activeMode !== "live-coach" && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Interview Assistant</h1>
            <p className="text-sm text-muted-foreground mt-1">Record practice interviews, use Live Coach for real-time help, and track your progress</p>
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
                onClick={() => { setActiveMode(t.key as typeof activeMode); if (t.key === "history") refreshLiveSessions(); }}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                  activeMode === t.key ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Live Coach mode — takes full width/height */}
      {activeMode === "live-coach" && (
        <div className="flex flex-col h-full">
          {/* Embedded nav to switch back */}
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
            <LiveCoach />
          </div>
        </div>
      )}

      {activeMode === "configure" && (
        <div className="bg-white border border-border rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-lg">Configure Interview Session</h2>
          <p className="text-sm text-muted-foreground">Set up your practice session. Recordings auto-save to your Application Tracker.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div><label className="text-xs text-muted-foreground block mb-1">Session Name *</label><input placeholder="e.g., Goldman Superday Prep" value={sessionName} onChange={e => setSessionName(e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm" /></div>
            <div><label className="text-xs text-muted-foreground block mb-1">Company</label><select value={company} onChange={e => setCompany(e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm"><option value="">General</option>{["Goldman Sachs","JPMorgan","Morgan Stanley","Evercore","Lazard","Blackstone","KKR","Citadel"].map(c => <option key={c}>{c}</option>)}</select></div>
            <div><label className="text-xs text-muted-foreground block mb-1">Role</label><input placeholder="e.g., IBD Analyst" value={role} onChange={e => setRole(e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm" /></div>
          </div>
          <button onClick={startSession} disabled={!sessionName.trim()} className="w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity">Start Recording Session</button>
          <p className="text-xs text-muted-foreground text-center">Recordings will auto-save to your <Link href="/app/recruitment-progress" className="text-primary hover:underline">Application Tracker</Link></p>
        </div>
      )}

      {activeMode === "recording" && currentSession && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white border border-border rounded-xl p-4">
            <div><div className="font-semibold">{currentSession.name}</div><div className="text-xs text-muted-foreground">{currentSession.company} · {currentSession.role}</div></div>
            <button onClick={finishSession} className="text-sm text-primary font-medium hover:underline">Finish & View History</button>
          </div>
          <InterviewRecorder onTranscription={onTranscription} maxDuration={300} />

          {currentSession.aiScore !== null && (
            <div className="bg-green-50 border border-green-200 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-green-900">AI Feedback</h3>
                <div className="text-3xl font-bold text-green-700">{currentSession.aiScore}%</div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center bg-white rounded-xl p-3"><div className="text-xs text-muted-foreground">Questions</div><div className="text-xl font-bold">{currentSession.questionCount}</div></div>
                <div className="text-center bg-white rounded-xl p-3"><div className="text-xs text-muted-foreground">Duration</div><div className="text-xl font-bold">{currentSession.duration}</div></div>
                <div className="text-center bg-white rounded-xl p-3"><div className="text-xs text-muted-foreground">Saved to Tracker</div><div className="text-xl font-bold">{currentSession.savedToTracker ? "✓" : "—"}</div></div>
              </div>
              <p className="text-sm text-green-800 leading-relaxed">{currentSession.aiFeedback}</p>
              <div className="flex gap-2 mt-4">
                <Link href="/app/recruitment-progress" className="text-xs bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700">View in Tracker</Link>
                <Link href="/app/exams" className="text-xs border border-green-300 px-4 py-2 rounded-lg font-medium hover:bg-green-100">View Exams</Link>
              </div>
            </div>
          )}
        </div>
      )}

      {activeMode === "history" && (
        <div className="space-y-3">
          <h2 className="font-semibold text-lg">Session History ({sessions.length + liveSessions.length})</h2>

          {/* Live Coach sessions */}
          {liveSessions.map(s => (
            <div key={s.id} className="bg-white border border-primary/20 border-l-[3px] border-l-primary rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">🎙 Live Coach Session</h4>
                    <span className="text-[9px] bg-primary/10 text-primary font-medium px-2 py-0.5 rounded-full">Live</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(s.date).toLocaleDateString()} · {s.language} · {s.viewMode} mode · {s.audioSource} audio
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-foreground">{s.stats.utterances} utts</div>
                  <div className="text-[10px] text-muted-foreground">{s.stats.questionsDetected} questions</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-[10px] text-muted-foreground mt-2">
                <span>💡 {s.stats.hintsGenerated} hints</span>
                <span>📝 {s.stats.notesGenerated} notes</span>
                <span>
                  ⏱ {Math.round((s.stats.endedAt - s.stats.startedAt) / 60000)} min
                </span>
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => setShowTranscript(showTranscript === s.id ? null : s.id)}
                  className="text-xs text-primary font-medium hover:underline"
                >
                  View Transcript ({s.transcript.length} lines)
                </button>
              </div>
              {showTranscript === s.id && (
                <div className="mt-3 space-y-3">
                  <div className="p-3 bg-muted/30 rounded-lg max-h-48 overflow-y-auto">
                    {s.transcript.map((l, i) => (
                      <div key={i} className={cn("text-xs py-0.5", l.isQuestion ? "text-amber-700 font-medium" : "text-muted-foreground")}>
                        <span className="font-semibold text-primary">{l.speaker}:</span> {l.text}
                      </div>
                    ))}
                  </div>
                  {s.hints.length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-primary font-medium">View {s.hints.length} Hints</summary>
                      <div className="mt-2 space-y-2">
                        {s.hints.map((h, i) => (
                          <div key={i} className="bg-amber-50 border border-amber-200 rounded-lg p-2">
                            <div className="font-medium text-amber-800">{h.question}</div>
                            <div className="text-muted-foreground mt-1">{h.answer}</div>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Recorded sessions */}
          {sessions.map(s => (
            <div key={s.id} className="bg-white border border-border rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">{s.name}</h4>
                    <span className="text-[9px] bg-muted text-muted-foreground font-medium px-2 py-0.5 rounded-full">Recorded</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{s.company} · {s.role} · {s.date}</div>
                </div>
                <div className="text-right"><div className={cn("text-lg font-bold", (s.aiScore||0) >= 80 ? "text-green-600" : "text-amber-600")}>{s.aiScore}%</div><div className="text-[10px] text-muted-foreground">{s.questionCount} questions</div></div>
              </div>
              <div className="flex gap-2 mt-3">
                <button onClick={() => setShowTranscript(showTranscript === s.id ? null : s.id)} className="text-xs text-primary font-medium hover:underline">View Transcript</button>
                <Link href="/app/recruitment-progress" className="text-xs text-muted-foreground hover:text-foreground">Tracker ↗</Link>
              </div>
              {showTranscript === s.id && (
                <div className="mt-3 p-3 bg-muted/30 rounded-lg max-h-48 overflow-y-auto">
                  <pre className="text-xs whitespace-pre-wrap">{s.transcript || "No transcript"}</pre>
                </div>
              )}
            </div>
          ))}

          {sessions.length === 0 && liveSessions.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm bg-white border border-border rounded-2xl">
              No sessions yet. Start a new recording or try the Live Coach above.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function generateFeedback(text: string, score: number): string {
  if (score >= 85) return "Excellent performance. Strong technical foundation demonstrated. Clear communication and structured responses. Consider practicing more advanced scenarios.";
  if (score >= 70) return "Good overall performance. Solid on fundamentals. Work on providing more specific examples and quantifying your impact in behavioral answers.";
  return "Adequate performance. Focus on strengthening technical explanations, particularly DCF and LBO walkthroughs. Practice speaking more slowly and structuring answers clearly.";
}

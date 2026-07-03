"use client";

import { useState, useEffect, useRef } from "react";

type ViewMode = "candidate" | "interviewer";

const DCF_PROMPT =
  "Walk me through how you'd build a DCF for a mid-market infrastructure asset with regulated cash flows. Include your approach to free cash flow projection, WACC estimation given the asset's capital structure, and terminal value methodology.";

const AI_HINT =
  "Infrastructure DCFs differ from standard corporate models: use unlevered FCF to the firm (not levered), WACC should reflect the regulatory allowed return / cost of capital, and terminal value is often a Gordon growth model with low perpetual growth (1-2%) given regulated inflation-linked cash flows. Don't forget maintenance capex.";

const FEEDBACK_LINES = [
  "Structure is solid so far. The unlevered FCF approach is correct for infrastructure assets.",
  "One note: make sure the WACC reflects the regulated allowed return, not a standard CAPM derivation.",
  "You're missing maintenance capex in your free cash flow projection — infrastructure assets have significant ongoing capital requirements.",
  "For terminal value, a Gordon growth model with 1-2% perpetual growth is standard. Avoid the exit multiple approach — it's less appropriate for regulated assets with infinite lives.",
  "Overall assessment: strong understanding of DCF mechanics. Push harder on the regulatory framework's impact on discount rates in your next answer.",
];

// ── Eye-off icon (inline SVG) ──────────────────────────────
function EyeOffIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    </svg>
  );
}

function SparkleIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2l2.4 7.2h7.6l-6 4.8 2.4 7.2-6-4.8-6 4.8 2.4-7.2-6-4.8h7.6z" />
    </svg>
  );
}

// ── Typewriter hook ───────────────────────────────────────
function useTypewriter(lines: string[], speed = 35) {
  const [displayed, setDisplayed] = useState<string[]>([]);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [currentCharIdx, setCurrentCharIdx] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Derived — no separate state needed
  const isComplete = currentLineIdx >= lines.length;

  useEffect(() => {
    if (isComplete) return;

    const currentLine = lines[currentLineIdx];

    intervalRef.current = setInterval(() => {
      setCurrentCharIdx(prev => {
        if (prev >= currentLine.length) {
          clearInterval(intervalRef.current!);
          setTimeout(() => {
            setDisplayed(d => [...d, currentLine]);
            setCurrentLineIdx(i => i + 1);
            setCurrentCharIdx(0);
          }, 400);
          return prev;
        }
        return prev + 1;
      });
    }, speed);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [currentLineIdx, lines, speed, isComplete]);

  const partialLine = currentLineIdx < lines.length
    ? lines[currentLineIdx].slice(0, currentCharIdx)
    : "";

  return { displayed, partialLine, isComplete };
}

// ── Typewriter display (keyed subcomponent — remounts on view change) ──
function TypewriterFeedback({ active }: { active: boolean }) {
  const { displayed, partialLine, isComplete } = useTypewriter(FEEDBACK_LINES, 30);

  if (!active) return null;

  return (
    <div className="mt-4 bg-primary/5 border border-primary/20 rounded-2xl p-5 animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="flex items-center gap-2 mb-3">
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
        </span>
        <span className="text-[10px] font-semibold text-green-700 uppercase tracking-wider">
          Live Feedback &middot; visible only to you
        </span>
      </div>
      <div className="space-y-1.5 font-mono text-xs text-foreground leading-relaxed min-h-[80px]">
        {displayed.map((line, i) => (
          <p key={i} className="py-0.5">{line}</p>
        ))}
        {partialLine && (
          <p className="py-0.5">
            {partialLine}
            <span className="inline-block w-1.5 h-4 bg-primary ml-0.5 animate-pulse align-middle" />
          </p>
        )}
        {!isComplete && displayed.length === 0 && !partialLine && (
          <p className="text-muted-foreground italic">Analyzing your response...</p>
        )}
        {isComplete && (
          <p className="text-green-600 font-medium pt-2">✓ Feedback complete — 5 insights generated</p>
        )}
      </div>
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────
export default function MockInterviewDemo() {
  const [view, setView] = useState<ViewMode>("candidate");

  return (
    <section className="py-20 bg-white" aria-labelledby="demo-heading">
      <div className="container-page">
        {/* Hidden heading for screen readers */}
        <h2 id="demo-heading" className="sr-only">
          Interactive demo: experience the Candidate and Interviewer views side-by-side with AI-powered assistance
        </h2>

        <div className="text-center mb-10">
          <p className="text-xs font-semibold text-primary uppercase tracking-widest mb-3">Interactive Demo</p>
          <h3 className="text-3xl font-bold text-foreground">See Both Sides of the Interview</h3>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm">
            Toggle between what the candidate sees (with AI hints) and what the interviewer sees (without)
          </p>
        </div>

        {/* ── View Toggle ──────────────────────────────────── */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex bg-muted rounded-xl p-1 gap-0.5" role="tablist" aria-label="Interview view mode">
            <button
              role="tab"
              aria-selected={view === "candidate"}
              aria-label="Candidate view — shows AI assist panel"
              onClick={() => setView("candidate")}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                view === "candidate"
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              👤 Candidate View
            </button>
            <button
              role="tab"
              aria-selected={view === "interviewer"}
              aria-label="Interviewer view — hides AI assist, shows live feedback"
              onClick={() => setView("interviewer")}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                view === "interviewer"
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              🎯 Interviewer View
            </button>
          </div>
        </div>

        {/* ── Main Panel ───────────────────────────────────── */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="flex flex-col md:flex-row">
              {/* ── Left: Interview Prompt + Notes ──────────────── */}
              <div className="flex-1 p-6 border-b md:border-b-0 md:border-r border-border">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <span className="text-sm font-bold text-primary">Q</span>
                  </div>
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                    Interview Question
                  </span>
                </div>

                <p className="text-sm text-foreground leading-relaxed mb-6">
                  {DCF_PROMPT}
                </p>

                {/* Candidate notes area */}
                <div className="border border-border rounded-xl p-4 bg-muted/20">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Candidate&apos;s Notes
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-3 h-3 rounded-full border border-border" />
                      <span className="h-3 bg-muted rounded w-3/4" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-3 h-3 rounded-full border border-border" />
                      <span className="h-3 bg-muted rounded w-1/2" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-3 h-3 rounded-full border border-border" />
                      <span className="h-3 bg-muted rounded w-2/3" />
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground/60 mt-3 italic">
                    Think through the structure before answering. Start with unlevered FCF.
                  </p>
                </div>
              </div>

              {/* ── Right: AI Assist Panel ──────────────────────── */}
              <div className="w-full md:w-[240px] relative flex-shrink-0">
                {/* Blur overlay for Interviewer view */}
                {view === "interviewer" && (
                  <div className="absolute inset-0 z-10 bg-white/70 backdrop-blur-sm rounded-br-2xl md:rounded-br-none flex flex-col items-center justify-center gap-2 p-4 transition-all duration-300">
                    <EyeOffIcon size={24} />
                    <span className="text-xs font-semibold text-muted-foreground text-center">
                      Hidden from interviewer
                    </span>
                    <span className="text-[10px] text-muted-foreground/60 text-center">
                      AI panel is only visible to the candidate
                    </span>
                  </div>
                )}

                <div className={`p-5 transition-opacity duration-300 ${view === "interviewer" ? "opacity-30" : ""}`}>
                  <div className="flex items-center gap-2 mb-3 pb-2 border-b border-border">
                    <SparkleIcon size={14} />
                    <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">
                      AI Assist
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {AI_HINT}
                  </p>
                  <div className="mt-3 pt-2 border-t border-border">
                    <span className="text-[9px] text-muted-foreground/60 italic">
                      Only visible to you. The interviewer cannot see this panel.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Live Feedback Box (Interviewer view only) ────────── */}
          <TypewriterFeedback key={view} active={view === "interviewer"} />
        </div>

        {/* ── Caption ────────────────────────────────────────── */}
        <p className="text-center text-[10px] text-muted-foreground/60 mt-6">
          This is how InterviewBanker&apos;s Live Coach works during real interviews — AI assistance visible only to the candidate.
        </p>
      </div>
    </section>
  );
}

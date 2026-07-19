"use client";

import { useState, useEffect } from "react";

const transcript = [
  { speaker: "Interviewer", text: "Walk me through how you would value a mid-market infrastructure asset with regulated cash flows.", isQuestion: true },
  { speaker: "Candidate", text: "I would use a DCF approach with unlevered free cash flow to the firm, projecting out 10 years given the long asset life. For WACC, I'd use the regulatory allowed return rather than a standard CAPM since the cash flows are essentially guaranteed by the regulator." },
  { speaker: "Interviewer", text: "And how would you handle terminal value for this type of asset?", isQuestion: true },
  { speaker: "Candidate", text: "For regulated infrastructure, I'd use the Gordon growth model with 1-2% perpetual growth tied to inflation. An exit multiple doesn't make sense here since these assets typically have indefinite useful lives and there isn't a liquid transaction market for mid-market infra." },
];

const hints = [
  { question: "Walk me through how you would value a mid-market infrastructure asset...", answer: "Use unlevered FCF to the firm (not levered). WACC = regulatory allowed return, not standard CAPM. Terminal value = Gordon growth with 1-2% inflation-linked growth. Don't forget maintenance capex — infrastructure is capex-heavy." },
  { question: "And how would you handle terminal value for this type of asset?", answer: "Gordon growth model with perpetual growth at inflation (1-2%). Avoid exit multiple — there's no liquid market for mid-market infra transactions. The regulatory framework effectively guarantees an infinite asset life, making perpetuity the correct methodology." },
];

export default function LiveCoachPreview() {
  const [visibleLines, setVisibleLines] = useState(0);

  useEffect(() => {
    if (visibleLines >= transcript.length + hints.length) return;
    const t = setTimeout(() => setVisibleLines(v => v + 1), visibleLines === 0 ? 600 : 1200);
    return () => clearTimeout(t);
  }, [visibleLines]);

  return (
    <section className="py-20 bg-muted/30">
      <div className="max-w-5xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-xs font-semibold text-primary mb-4">
            🎙 Real-Time AI Interview Coach
          </div>
          <h2 className="text-3xl font-bold text-foreground mb-3">
            Live Transcription + Instant AI Hints
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed text-sm">
            Share your browser tab audio during any video interview and get <strong className="text-foreground">real-time transcripts</strong> with automatic speaker detection. When the interviewer asks a technical question, our AI instantly surfaces a <strong className="text-foreground">targeted answer hint</strong> — the exact formula, framework, or key points. After your session, review the full transcript, hints, and a scored AI performance summary.
          </p>
        </div>

        {/* Live Coach preview — matches the in-app UI */}
        <div className="bg-[#0d0d0d] border border-[#2a2a2a] rounded-2xl overflow-hidden shadow-2xl">
          {/* Top bar */}
          <div className="flex items-center gap-2.5 px-4 py-2.5 bg-[#1a1a1a] border-b border-[#2a2a2a]">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-medium">Listening</span>
            <span className="text-slate-600 text-[10px]">|</span>
            <span className="text-[10px] text-primary font-medium">EN</span>
            <div className="flex-1" />
            <span className="text-[10px] text-slate-500">Live Coach</span>
          </div>

          {/* Transcript + Sidebar */}
          <div className="flex h-[420px]">
            {/* Transcript panel */}
            <div className="flex-1 overflow-y-auto p-4 text-sm leading-relaxed border-r border-[#2a2a2a]">
              {transcript.slice(0, visibleLines).map((line, i) => (
                <div key={i} className="mb-2">
                  <div className={line.isQuestion ? "font-medium text-white" : "text-slate-300"}>
                    <span className="text-[10px] font-semibold text-primary mr-1.5">{line.speaker}:</span>
                    {line.text}
                  </div>
                  {/* Show hint below questions */}
                  {line.isQuestion && visibleLines > transcript.length && (() => {
                    const hint = hints.find(h => line.text.startsWith(h.question.slice(0, 30)));
                    if (!hint) return null;
                    const shouldShow = visibleLines > transcript.length + hints.indexOf(hint);
                    return shouldShow ? (
                      <div className="ml-4 mt-1 mb-2 pl-3 py-1.5 border-l-[3px] border-l-amber-400 bg-amber-500/5 rounded-r text-xs text-slate-400">
                        <span className="text-[9px] font-semibold text-amber-500 uppercase tracking-wide mr-1.5">💡 Hint</span>
                        {hint.answer}
                      </div>
                    ) : null;
                  })()}
                </div>
              ))}
              {visibleLines < transcript.length && (
                <div className="flex items-center gap-1 text-slate-600 text-xs mt-2">
                  <span className="w-1.5 h-4 bg-primary animate-pulse rounded-sm" />
                  Transcribing…
                </div>
              )}
            </div>

            {/* Hints sidebar */}
            <div className="w-[300px] flex flex-col bg-[#111]">
              <div className="px-3 py-2 border-b border-[#2a2a2a]">
                <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wide">💡 Hints ({hints.length})</span>
              </div>
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                {hints.map((h, i) => (
                  visibleLines > transcript.length + i ? (
                    <div key={i} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl border-l-[3px] border-l-amber-400 p-3">
                      <div className="text-[9px] font-semibold text-amber-500 uppercase tracking-wide mb-1.5">Answer Hint</div>
                      <div className="text-xs font-medium text-slate-200 mb-2 pb-2 border-b border-[#2a2a2a] line-clamp-2">{h.question}</div>
                      <div className="text-xs leading-relaxed text-slate-400">{h.answer}</div>
                    </div>
                  ) : (
                    <div key={i} className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3 animate-pulse">
                      <div className="h-3 bg-[#2a2a2a] rounded w-1/3 mb-2" />
                      <div className="h-3 bg-[#2a2a2a] rounded w-full mb-1" />
                      <div className="h-3 bg-[#2a2a2a] rounded w-2/3" />
                    </div>
                  )
                ))}
              </div>
            </div>
          </div>

          {/* Bottom stats */}
          <div className="flex items-center gap-4 px-4 py-2 bg-[#1a1a1a] border-t border-[#2a2a2a] text-[10px] text-slate-500">
            <span>Utterances: <strong className="text-slate-300">4</strong></span>
            <span>Questions: <strong className="text-slate-300">2</strong></span>
            <span>Hints: <strong className="text-slate-300">{hints.length}</strong></span>
            <span className="ml-auto">English</span>
          </div>
        </div>

      </div>
    </section>
  );
}

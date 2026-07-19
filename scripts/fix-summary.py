"""Fix summary: remove notes references, add transcript-based analysis."""
with open("src/components/LiveCoach.tsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Remove "const allNotes" line
content = content.replace(
    '    const allNotes = notes.map(n => n.text).join("\\n");\n\n    // Generate AI session summary',
    '    // Generate AI session summary'
)

# 2. Add full transcript extraction before "Generate AI session summary"
old = '    // Generate AI session summary\n    let aiSummary = "";'
new = '''    // Full transcript for AI analysis
    const fullTranscript = transcriptRef.current
      .filter(l => l.isFinal)
      .map(l => `${l.speaker}: ${l.text}`)
      .join("\\n");

    // Generate AI session summary
    let aiSummary = "";'''
content = content.replace(old, new, 1)

# 3. Replace the summary prompt
old3 = '          transcript: `SESSION DEBRIEF:\\nDuration: ${Math.floor(duration/60)}m ${duration%60}s\\nQuestions asked: ${questionsAsked.length}\\nHints generated: ${allHints.length}\\nNotes: ${allNotes.length}\\n\\nQUESTIONS:\\n${questionsAsked.join("\\n")}\\n\\nHINTS:\\n${allHints}\\n\\nNOTES:\\n${allNotes}`,'
new3 = '          transcript: `Analyze this mock IB interview session and provide a performance assessment.\\n\\nDURATION: ${Math.floor(duration/60)}m ${duration%60}s | QUESTIONS: ${questionsAsked.length} | HINTS: ${hints.length}\\n\\nQUESTIONS ASKED:\\n${questionsAsked.join("\\n")}\\n\\nHINTS PROVIDED:\\n${allHints}\\n\\nFULL TRANSCRIPT:\\n${fullTranscript.slice(-3000)}\\n\\nBased on the above, assess: 1) Overall performance (2-3 sentences) 2) Response quality vs the hints — did the candidate address the questions well? 3) 2-3 specific strengths 4) 2-3 specific areas to improve. Be direct and actionable.`,'
content = content.replace(old3, new3)

# 4. Replace the sidebar tabs with hints-only panel
old4 = """        {/* Sidebar: Hints + Notes */}
        <div className="w-[320px] flex flex-col border-l border-border bg-muted/20 shrink-0">
          <div className="flex border-b border-border shrink-0">
            <button onClick={() => setSidebarTab("hints")} className={cn("flex-1 py-2 text-[11px] font-semibold text-center border-b-2 transition-colors", sidebarTab === "hints" ? "text-primary border-primary" : "text-muted-foreground border-transparent hover:text-foreground")}>💡 Hints ({hints.length})</button>
            <button onClick={() => setSidebarTab("notes")} className={cn("flex-1 py-2 text-[11px] font-semibold text-center border-b-2 transition-colors", sidebarTab === "notes" ? "text-primary border-primary" : "text-muted-foreground border-transparent hover:text-foreground")}>📝 Notes ({notes.length})</button>
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {sidebarTab === "hints" && (
              hints.length === 0
                ? <div className="text-center text-muted-foreground mt-16 text-xs">💡 Answer hints appear here<br />when the interviewer asks a question.</div>
                : hints.map(h => (
                  <div key={h.id} className="bg-white border border-border rounded-xl border-l-[3px] border-l-amber-400 p-3">
                    <div className="text-[9px] font-semibold text-amber-600 uppercase tracking-wide mb-1.5">Answer Hint</div>
                    <div className="text-xs font-medium text-foreground mb-2 pb-2 border-b border-border">{h.question}</div>
                    <div className="text-xs leading-relaxed text-muted-foreground">{h.answer}</div>
                  </div>
                ))
            )}
            {sidebarTab === "notes" && (
              notes.length === 0
                ? <div className="text-center text-muted-foreground mt-16 text-xs">📝 Notes appear here<br />as the candidate responds.</div>
                : notes.map(n => (
                  <div key={n.id} className="bg-white border border-border rounded-xl border-l-[3px] border-l-primary p-3">
                    <div className="text-[9px] font-semibold text-primary uppercase tracking-wide mb-1.5">Note</div>
                    <div className="text-xs leading-relaxed text-muted-foreground whitespace-pre-wrap">{n.text}</div>
                  </div>
                ))
            )}
          </div>
        </div>"""

new4 = """        {/* Sidebar: Hints */}
        <div className="w-[320px] flex flex-col border-l border-border bg-muted/20 shrink-0">
          <div className="px-3 py-2 border-b border-border shrink-0">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">💡 Hints ({hints.length})</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {hints.length === 0
              ? <div className="text-center text-muted-foreground mt-16 text-xs">💡 Answer hints appear here<br />when the interviewer asks a question.</div>
              : hints.map(h => (
                <div key={h.id} className="bg-white border border-border rounded-xl border-l-[3px] border-l-amber-400 p-3">
                  <div className="text-[9px] font-semibold text-amber-600 uppercase tracking-wide mb-1.5">Answer Hint</div>
                  <div className="text-xs font-medium text-foreground mb-2 pb-2 border-b border-border">{h.question}</div>
                  <div className="text-xs leading-relaxed text-muted-foreground">{h.answer}</div>
                </div>
              ))
            }
          </div>
        </div>"""
content = content.replace(old4, new4)

# 5. Remove "Notes" from bottom stats bar
content = content.replace(
    '        <span>Notes: <strong className="text-foreground">{stats.notes}</strong></span>\n',
    ''
)

with open("src/components/LiveCoach.tsx", "w", encoding="utf-8") as f:
    f.write(content)
print("All fixes applied")

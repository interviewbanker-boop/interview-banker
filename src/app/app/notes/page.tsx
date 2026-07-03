"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { SearchIcon } from "@/components/icons";

interface Note {
  id: string;
  title: string;
  content: string;
  company: string;
  category: string;
  difficulty: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  linkedInterview?: string;
}

const initialNotes: Note[] = [
  { id: "n1", title: "DCF Walkthrough Practice", company: "Goldman Sachs", category: "Technical", difficulty: "Analyst", tags: ["DCF", "Valuation", "IB"], createdAt: "2026-06-28", updatedAt: "2026-06-30", content: "Key framework: 1) Project UFCF 5-10 years, 2) Calculate WACC, 3) Terminal value via Gordon Growth or Exit Multiple, 4) Discount all CFs, 5) Bridge to equity value." },
  { id: "n2", title: "Why Investment Banking Answer", company: "JPMorgan", category: "Behavioral", difficulty: "Analyst", tags: ["Fit", "Story"], createdAt: "2026-06-25", updatedAt: "2026-06-27", content: "Structure: 1) Finance foundation in college, 2) Internship experience on M&A deal, 3) Love for analytical rigor and fast pace, 4) Long-term goal in PE/corporate development." },
  { id: "n3", title: "LBO Model Assumptions Checklist", company: "Morgan Stanley", category: "Technical", difficulty: "Associate", tags: ["LBO", "PE", "Returns"], createdAt: "2026-06-22", updatedAt: "2026-06-22", content: "Entry: 8.0x EBITDA, 60% debt/40% equity. Debt: Term Loan A (SOFR+300), Senior Notes (6.5%), Mezz (12%+2% PIK). Exit Year 5 at 9.0x. Target IRR > 20%." },
  { id: "n4", title: "M&A Accretion/Dilution Key Points", company: "Evercore", category: "Technical", difficulty: "Associate", tags: ["M&A", "EPS", "Deal Structure"], createdAt: "2026-06-20", updatedAt: "2026-06-21", content: "All-stock: Acquirer P/E > Target P/E = Accretive. Cash deal: Foregone interest income vs. incremental interest expense. Synergies phase in over 2-3 years. PPA amortization reduces EPS." },
  { id: "n5", title: "Follow-up Questions After Interview", company: "Barclays", category: "Behavioral", difficulty: "Analyst", tags: ["Questions", "Fit"], createdAt: "2026-06-18", updatedAt: "2026-06-18", content: "1) How is the analyst program structured for mentorship? 2) What sectors is your team most active in right now? 3) How do you think about the current M&A environment?" },
  { id: "n6", title: "Market Update Notes - June 2026", company: "General", category: "Industry", difficulty: "Associate", tags: ["Markets", "Rates", "M&A"], createdAt: "2026-06-15", updatedAt: "2026-06-16", content: "Fed held rates at current level. M&A volumes recovering in FIG and TMT. PE dry powder at record $2.5T. IPO window cautiously reopening. Key: rates stabilizing should drive H2 deal activity." },
];

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [search, setSearch] = useState("");
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newNote, setNewNote] = useState({ title: "", content: "", company: "General", category: "Technical", difficulty: "Analyst", tags: "" });

  const filtered = notes.filter((n) =>
    !search || n.title.toLowerCase().includes(search.toLowerCase()) ||
    n.company.toLowerCase().includes(search.toLowerCase()) ||
    n.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()))
  );

  if (selectedNote) {
    return (
      <div className="max-w-3xl space-y-6">
        <button onClick={() => setSelectedNote(null)} className="text-sm text-primary hover:underline">← Back to Notes</button>
        <div className="bg-white border border-border rounded-2xl p-8">
          <div className="flex items-center gap-2 mb-4">
            {selectedNote.tags.map((t) => (
              <span key={t} className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{t}</span>
            ))}
            <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full ml-auto",
              selectedNote.difficulty === "Analyst" ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"
            )}>{selectedNote.difficulty}</span>
          </div>
          <h1 className="text-2xl font-bold mb-2">{selectedNote.title}</h1>
          <div className="flex items-center gap-3 text-sm text-muted-foreground mb-6">
            <span>{selectedNote.company}</span><span>·</span><span>{selectedNote.category}</span><span>·</span><span>Updated {selectedNote.updatedAt}</span>
          </div>
          <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">{selectedNote.content}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Interview Notes</h1>
          <p className="text-sm text-muted-foreground mt-1">Your personal interview preparation notes</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="bg-gradient-brand text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:opacity-90">+ New Note</button>
      </div>

      <div className="relative w-64">
        <SearchIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text" placeholder="Search notes..." value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((note) => (
          <button key={note.id} onClick={() => setSelectedNote(note)}
            className="text-left bg-white border border-border rounded-xl p-5 hover:border-primary/30 hover:shadow-md transition-all">
            <div className="flex items-center gap-2 mb-3">
              {note.tags.slice(0, 2).map((t) => (
                <span key={t} className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{t}</span>
              ))}
              <span className="text-[10px] text-muted-foreground ml-auto">{note.updatedAt}</span>
            </div>
            <h3 className="font-semibold text-sm mb-2 line-clamp-2">{note.title}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{note.content}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{note.company}</span><span>·</span><span>{note.category}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Create Note Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-4">Create New Note</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Title</label>
                <input type="text" value={newNote.title} onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Note title" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Company</label>
                  <select value={newNote.company} onChange={(e) => setNewNote({ ...newNote, company: e.target.value })}
                    className="w-full border border-border rounded-lg px-2 py-2 text-sm">
                    {["General","Goldman Sachs","JPMorgan","Morgan Stanley","Evercore","Barclays"].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Category</label>
                  <select value={newNote.category} onChange={(e) => setNewNote({ ...newNote, category: e.target.value })}
                    className="w-full border border-border rounded-lg px-2 py-2 text-sm">
                    {["Technical","Behavioral","Industry","Case Study"].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Difficulty</label>
                  <select value={newNote.difficulty} onChange={(e) => setNewNote({ ...newNote, difficulty: e.target.value })}
                    className="w-full border border-border rounded-lg px-2 py-2 text-sm">
                    {["Analyst","Associate","VP"].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Tags (comma-separated)</label>
                <input type="text" value={newNote.tags} onChange={(e) => setNewNote({ ...newNote, tags: e.target.value })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm" placeholder="DCF, Valuation, LBO" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">Content</label>
                <textarea value={newNote.content} onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm h-32 resize-none" placeholder="Write your note..." />
              </div>
              <div className="flex gap-3 justify-end">
                <button onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-accent">Cancel</button>
                <button onClick={() => {
                  if (!newNote.title.trim()) return;
                  const note = {
                    id: "n" + Date.now(), title: newNote.title, content: newNote.content, company: newNote.company,
                    category: newNote.category, difficulty: newNote.difficulty,
                    tags: newNote.tags.split(",").map(t => t.trim()).filter(Boolean),
                    createdAt: new Date().toISOString().split("T")[0], updatedAt: new Date().toISOString().split("T")[0],
                  };
                  setNotes(prev => [note, ...prev]);
                  setShowCreate(false);
                  setNewNote({ title: "", content: "", company: "General", category: "Technical", difficulty: "Analyst", tags: "" });
                  setSearch("");
                }} className="bg-gradient-brand text-white px-4 py-2 text-sm rounded-lg font-medium hover:opacity-90">Save Note</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

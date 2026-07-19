"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { MapPinIcon, CalendarIcon, ArrowRightIcon, CheckCircleIcon, XIcon } from "@/components/icons";

interface InterviewExam {
  id: string; name: string; date: string; duration: string; status: "Upcoming"|"Completed"|"In Progress"; notes: string;
}

interface Application {
  id: string; company: string; role: string; location: string; industry: string;
  status: "Saved" | "Applied" | "Interviewing" | "Offer Received" | "Accepted" | "Rejected" | "Withdrawn" | "Completed";
  appliedDate: string; link: string; notes: string; feedback: string; completedDate: string;
  offerDetails: string; interviewRounds: number; interviewStage: string; exams: InterviewExam[];
}

const statusConfig: Record<string,{label:string;color:string;bg:string}> = {
  Saved: {label:"Saved",color:"text-gray-600",bg:"bg-gray-50"},
  Applied: {label:"Applied",color:"text-blue-600",bg:"bg-blue-50"},
  Interviewing: {label:"Interviewing",color:"text-amber-600",bg:"bg-amber-50"},
  "Offer Received": {label:"Offer Received",color:"text-green-600",bg:"bg-green-50"},
  Accepted: {label:"Accepted",color:"text-emerald-600",bg:"bg-emerald-50"},
  Rejected: {label:"Rejected",color:"text-red-600",bg:"bg-red-50"},
  Withdrawn: {label:"Withdrawn",color:"text-gray-500",bg:"bg-gray-50"},
  Completed: {label:"Completed",color:"text-purple-600",bg:"bg-purple-50"},
};

const stages = ["Saved","Applied","Interviewing","Offer Received","Accepted","Rejected","Withdrawn","Completed"];

export default function RecruitmentProgressPage() {
  const { user: fbUser, loading: authLoading } = useFirebaseAuth();
  const isGuest = fbUser?.isGuest ?? true;

  const [apps, setApps] = useState<Application[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const s = localStorage.getItem("ib_applications");
        if (s) {
          // Ensure every loaded app has all required fields with defaults
          return JSON.parse(s).map((a: Partial<Application>) => ({
            id: a.id || "", company: a.company || "", role: a.role || "", location: a.location || "",
            industry: a.industry || "Investment Banking", status: a.status || "Saved",
            appliedDate: a.appliedDate || "", link: a.link || "", notes: a.notes || "",
            feedback: a.feedback || "", completedDate: a.completedDate || "",
            offerDetails: a.offerDetails || "", interviewRounds: a.interviewRounds || 0,
            interviewStage: a.interviewStage || "", exams: Array.isArray(a.exams) ? a.exams : [],
          }));
        }
      } catch { }
    }
    return [];
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState<string | null>(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [newApp, setNewApp] = useState({ company:"", role:"", location:"", industry:"Investment Banking", link:"" });

  const saveApps = (updated: Application[]) => { setApps(updated); localStorage.setItem("ib_applications", JSON.stringify(updated)); };

  const addApplication = () => {
    if (!newApp.company.trim()) return;
    const app: Application = {
      id: Date.now().toString(36), ...newApp, status: "Saved", appliedDate: new Date().toISOString().split("T")[0],
      link: newApp.link, notes: "", feedback: "", completedDate: "", offerDetails: "", interviewRounds: 0,
      interviewStage: "", exams: [],
    };
    saveApps([app, ...apps]);
    setNewApp({ company:"", role:"", location:"", industry:"Investment Banking", link:"" });
  };

  const updateStatus = (id: string, status: Application["status"]) => {
    const updated = apps.map(a => a.id === id ? { ...a, status, ...(status === "Completed" ? { completedDate: new Date().toISOString().split("T")[0] } : {}) } : a);
    if (status === "Completed") { setShowFeedback(id); }
    else { setShowFeedback(null); }
    saveApps(updated);
  };

  const updateField = (id: string, field: string, value: string | number) => {
    saveApps(apps.map(a => a.id === id ? { ...a, [field]: value } : a));
  };

  const submitFeedback = (id: string) => {
    const app = apps.find(a => a.id === id);
    if (!app || !app.feedback.trim()) { setShowFeedback(null); return; }

    // Save as a Community post in "Interview Experience" category
    try {
      const POSTS_KEY = "ib_community_posts";
      const existing = localStorage.getItem(POSTS_KEY);
      const posts = existing ? JSON.parse(existing) : [];
      const communityPost = {
        id: "post_fb_" + new Date().getTime().toString(36),
        title: `${app.company} — ${app.role} Interview Experience`,
        body: `**Company:** ${app.company}\n**Role:** ${app.role}\n**Location:** ${app.location}\n**Industry:** ${app.industry}\n**Interview Rounds:** ${app.interviewRounds || "N/A"}\n**Date Completed:** ${app.completedDate || new Date().toISOString().split("T")[0]}\n\n---\n\n${app.feedback}`,
        authorId: fbUser?.uid || "user_unknown",
        authorName: fbUser?.displayName || "Candidate",
        category: "Interview Experience",
        tags: [app.company.toLowerCase().replace(/\s+/g, "_"), app.industry.toLowerCase().replace(/\s+/g, "_"), "interview_feedback"],
        likeCount: 0, dislikeCount: 0, replyCount: 0, viewCount: 0,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), editedAt: null,
      };
      posts.unshift(communityPost);
      localStorage.setItem(POSTS_KEY, JSON.stringify(posts.slice(0, 2000)));
    } catch { /* Best effort — don't block the user */ }

    setShowFeedback(null);
  };

  const deleteApp = (id: string) => {
    if (confirm("Delete this application?")) saveApps(apps.filter(a => a.id !== id));
  };

  const filtered = apps.filter(a => {
    if (filter !== "All" && a.status !== filter) return false;
    if (search) { const q = search.toLowerCase(); if (!a.company.toLowerCase().includes(q) && !a.role.toLowerCase().includes(q)) return false; }
    return true;
  });

  const stats = { total: apps.length, active: apps.filter(a => !["Rejected","Withdrawn","Completed"].includes(a.status)).length, offers: apps.filter(a => a.status === "Offer Received" || a.status === "Accepted").length, completed: apps.filter(a => a.status === "Completed").length };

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
        <h2 className="text-xl font-bold mb-2">Application Tracker</h2>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">Sign in to track your job applications, update status, and save positions from the Job Board.</p>
        <Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Sign In to Get Started</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-foreground">Application Tracker</h1><p className="text-sm text-muted-foreground mt-1">Track your job applications from the Job Board and beyond</p></div>
        <Link href="/campus" className="text-sm text-primary font-medium hover:underline flex items-center gap-1">Browse Jobs <ArrowRightIcon size={14}/></Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[{label:"Total",value:stats.total,color:"text-blue-600"},{label:"Active",value:stats.active,color:"text-amber-600"},{label:"Offers",value:stats.offers,color:"text-green-600"},{label:"Completed",value:stats.completed,color:"text-purple-600"}].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-border p-4 text-center"><div className={`text-2xl font-bold ${s.color}`}>{s.value}</div><div className="text-xs text-muted-foreground mt-1">{s.label}</div></div>
        ))}
      </div>

      {/* Add new application */}
      <div className="bg-white border border-border rounded-xl p-4">
        <h3 className="text-sm font-semibold mb-3">Add Application</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <input placeholder="Company" value={newApp.company} onChange={e => setNewApp({...newApp, company:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <input placeholder="Role" value={newApp.role} onChange={e => setNewApp({...newApp, role:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <input placeholder="Location" value={newApp.location} onChange={e => setNewApp({...newApp, location:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
          <select value={newApp.industry} onChange={e => setNewApp({...newApp, industry:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2">
            {["Investment Banking","Private Equity","Hedge Fund","Asset Management","Consulting","Fintech","Trading"].map(i => <option key={i}>{i}</option>)}
          </select>
          <input placeholder="Job Link (optional)" value={newApp.link} onChange={e => setNewApp({...newApp, link:e.target.value})} className="text-xs border border-border rounded-lg px-3 py-2" />
        </div>
        <button onClick={addApplication} disabled={!newApp.company.trim()} className="mt-3 text-xs bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 disabled:opacity-50">Add to Tracker</button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="text-xs border border-border rounded-lg px-3 py-2 w-40" />
        {["All",...stages].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={cn("text-[10px] px-2.5 py-1 rounded-full font-medium transition-colors", filter === s ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent")}>{s === "All" ? "All" : statusConfig[s]?.label || s}</button>
        ))}
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} applications</span>
      </div>

      {/* Pipeline */}
      <div className="bg-white border border-border rounded-xl p-4">
        <div className="flex items-center gap-0.5">
          {stages.map(s => {
            const count = apps.filter(a => a.status === s).length;
            return <div key={s} className="flex-1 text-center"><div className={cn("text-lg font-bold", statusConfig[s]?.color)}>{count}</div><div className="text-[9px] text-muted-foreground mt-0.5">{statusConfig[s]?.label}</div></div>;
          })}
        </div>
      </div>

      {/* Applications list */}
      <div className="space-y-3">
        {filtered.map(app => {
          const s = statusConfig[app.status];
          return (
            <div key={app.id} className="bg-white border border-border rounded-xl p-5 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-foreground">{app.company}</h4>
                    <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full", s.bg, s.color)}>{s.label}</span>
                    {app.interviewRounds > 0 && <span className="text-[10px] text-muted-foreground">{app.interviewRounds} round{app.interviewRounds>1?"s":""}</span>}
                    {app.interviewStage && <span className="text-[10px] bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded-full font-medium">{app.interviewStage}</span>}
                  </div>
                  <div className="text-sm text-muted-foreground mb-1">{app.role}</div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><MapPinIcon size={10}/>{app.location}</span><span>·</span><span>{app.industry}</span><span>·</span><span className="flex items-center gap-1"><CalendarIcon size={10}/>{app.appliedDate}</span>
                    {app.link && <a href={app.link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Job Link ↗</a>}
                  </div>

                  {/* Editing panel */}
                  {/* Interview stage selector — visible when status is Interviewing */}
                  {app.status === "Interviewing" && (
                    <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-xl space-y-3">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div>
                          <label className="text-[10px] text-purple-700 block mb-0.5">Interview Stage</label>
                          <select value={app.interviewStage} onChange={e => updateField(app.id, "interviewStage", e.target.value)}
                            className="text-xs border border-purple-200 rounded-lg px-2 py-1.5 bg-white">
                            <option value="">Select stage...</option>
                            <option value="Phone Screen">Phone Screen</option>
                            <option value="First Round">First Round</option>
                            <option value="Second Round">Second Round</option>
                            <option value="Superday">Superday / Final Round</option>
                            <option value="Technical Round">Technical Round</option>
                            <option value="Case Study">Case Study / Modeling Test</option>
                            <option value="HR Round">HR / Behavioral Round</option>
                            <option value="Group Interview">Group Interview</option>
                          </select>
                        </div>
                        <Link href={`/app/ai-assistant?company=${encodeURIComponent(app.company)}&stage=${encodeURIComponent(app.interviewStage || "")}`} className="text-[10px] bg-gradient-brand text-white px-3 py-1.5 rounded-full font-medium hover:opacity-90 flex items-center gap-1">🤖 AI Assistant</Link>
                        <Link href="/app/self-test" className="text-[10px] border border-purple-200 px-3 py-1.5 rounded-full font-medium hover:bg-purple-100 transition-colors text-purple-700">📝 Practice Questions</Link>
                      </div>

                      {/* Exams linked to this application */}
                      {app.exams.length > 0 && (
                        <div className="border-t border-purple-200 pt-3">
                          <h4 className="text-xs font-semibold text-purple-900 mb-2">Linked Interviews/Exams</h4>
                          {app.exams.map(ex => (
                            <div key={ex.id} className="flex items-center gap-2 text-xs text-purple-700 bg-white rounded-lg px-3 py-1.5 mb-1">
                              <span className="font-medium">{ex.name}</span>
                              <span>·</span>
                              <span>{ex.date}</span>
                              <span>·</span>
                              <span>{ex.duration}</span>
                              <span className={ex.status==="Completed"?"text-green-600":ex.status==="In Progress"?"text-amber-600":"text-blue-600"}>({ex.status})</span>
                              <Link
                                href={`/app/ai-assistant?company=${encodeURIComponent(app.company)}`}
                                className="ml-auto text-[10px] bg-gradient-brand text-white px-2.5 py-1 rounded-full font-medium hover:opacity-90 shrink-0"
                              >
                                Practice with AI Assistant
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add interview exam */}
                      <button
                        onClick={() => {
                          const name = prompt("Interview/Exam name:");
                          if (!name) return;
                          const date = prompt("Date (YYYY-MM-DD):", new Date().toISOString().split("T")[0]) || new Date().toISOString().split("T")[0];
                          const duration = prompt("Duration (e.g., 60 min):", "60 min") || "60 min";
                          const exam: InterviewExam = { id: Date.now().toString(36), name, date, duration, status: "Upcoming", notes: "" };
                          saveApps(apps.map(a => a.id === app.id ? { ...a, exams: [...a.exams, exam] } : a));
                        }}
                        className="text-[10px] bg-purple-600 text-white px-3 py-1 rounded-full font-medium hover:bg-purple-700 transition-colors"
                      >+ Add Interview/Exam</button>
                    </div>
                  )}

                  {editing === app.id && (
                    <div className="mt-3 p-3 bg-muted/30 rounded-lg space-y-2">
                      <div className="flex gap-2 flex-wrap">
                        <input placeholder="Notes" value={app.notes} onChange={e => updateField(app.id, "notes", e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 flex-1 min-w-[200px]" />
                        <input placeholder="Offer details" value={app.offerDetails} onChange={e => updateField(app.id, "offerDetails", e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 flex-1 min-w-[200px]" />
                        <input type="number" placeholder="Rounds" value={app.interviewRounds || ""} onChange={e => updateField(app.id, "interviewRounds", parseInt(e.target.value)||0)} className="text-xs border border-border rounded-lg px-2 py-1.5 w-20" />
                        <input placeholder="Job Link" value={app.link} onChange={e => updateField(app.id, "link", e.target.value)} className="text-xs border border-border rounded-lg px-2 py-1.5 flex-1 min-w-[200px]" />
                      </div>
                      <button onClick={() => setEditing(null)} className="text-xs bg-primary text-white px-3 py-1 rounded-lg">Done</button>
                    </div>
                  )}

                  {/* Feedback modal */}
                  {showFeedback === app.id && (
                    <div className="mt-3 p-4 bg-purple-50 border border-purple-200 rounded-xl">
                      <h4 className="text-sm font-semibold text-purple-900 mb-2">Share Your Experience</h4>
                      <p className="text-xs text-purple-700 mb-2">Your feedback helps other candidates prepare for their recruitment journey.</p>
                      <textarea
                        placeholder="What was the interview process like? Any tips for future candidates? What went well? What would you do differently?"
                        value={app.feedback}
                        onChange={e => updateField(app.id, "feedback", e.target.value)}
                        className="w-full text-xs border border-purple-200 rounded-lg px-3 py-2 h-24 resize-none bg-white"
                      />
                      <div className="flex gap-2 mt-2">
                        <button onClick={() => submitFeedback(app.id)} className="text-xs bg-purple-600 text-white px-4 py-1.5 rounded-lg font-medium">Submit Feedback</button>
                        <button onClick={() => setShowFeedback(null)} className="text-xs border border-purple-200 px-4 py-1.5 rounded-lg">Skip</button>
                      </div>
                    </div>
                  )}

                  {app.notes && editing !== app.id && <div className="mt-2 text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-1.5">📝 {app.notes}</div>}
                  {app.feedback && <div className="mt-2 text-xs text-purple-700 bg-purple-50 rounded-lg px-3 py-1.5">💬 {app.feedback}</div>}
                  {app.offerDetails && <div className="mt-2 text-xs text-green-700 bg-green-50 rounded-lg px-3 py-1.5">🏆 {app.offerDetails}</div>}
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-1.5 shrink-0 items-end">
                  <select value={app.status} onChange={e => updateStatus(app.id, e.target.value as Application["status"])}
                    className="text-[10px] border border-border rounded-lg px-2 py-1.5 bg-white font-medium">
                    {stages.map(st => <option key={st} value={st}>{statusConfig[st]?.label}</option>)}
                  </select>
                  <button onClick={() => setEditing(editing === app.id ? null : app.id)} className="text-[10px] text-muted-foreground hover:text-foreground">✏️ Edit</button>
                  <button onClick={() => deleteApp(app.id)} className="text-[10px] text-red-400 hover:text-red-600">🗑️ Delete</button>
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <div className="text-center py-12 text-muted-foreground text-sm">No applications yet. Browse the <Link href="/campus" className="text-primary hover:underline">Job Board</Link> to get started.</div>}
      </div>
    </div>
  );
}

"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/useAuth";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUESTION_BANK_1000 } from "@/lib/questionBank1000";
import { MicIcon, ZapIcon, CheckCircleIcon, ChevronRightIcon, ArrowRightIcon, StarIcon } from "@/components/icons";

type Config = { company: string; role: string; level: string; language: string; interviewerType: string; numQuestions: number; questionSource: string; };
type QuestionItem = { id: string; text: string; category: string; difficulty: string; };
type Answer = { questionId: string; transcript: string; score: number | null; feedback: string; };
type Session = { id: string; config: Config; questions: QuestionItem[]; answers: Answer[]; overallScore: number | null; status: "Complete" | "Incomplete"; date: string; };

const PRESETS = [
  { company:"Goldman Sachs", role:"IBD Summer Analyst", level:"Analyst", language:"English", interviewerType:"Technical", numQuestions:8, questionSource:"mixed" },
  { company:"JPMorgan", role:"IBD Associate", level:"Associate", language:"English", interviewerType:"Mixed", numQuestions:8, questionSource:"mixed" },
  { company:"Morgan Stanley", role:"M&A Analyst", level:"Analyst", language:"English", interviewerType:"Technical", numQuestions:8, questionSource:"mixed" },
  { company:"Evercore", role:"Restructuring Associate", level:"Associate", language:"English", interviewerType:"Mixed", numQuestions:6, questionSource:"mixed" },
  { company:"Blackstone", role:"PE Analyst", level:"Analyst", language:"English", interviewerType:"Technical", numQuestions:8, questionSource:"mixed" },
  { company:"General", role:"Investment Banking Analyst", level:"Analyst", language:"English", interviewerType:"Behavioral", numQuestions:6, questionSource:"behavioral" },
];

const ALL_QUESTIONS: QuestionItem[] = [
  ...FINANCE_QUESTIONS.map(q => ({ id: q.id, text: q.text, category: q.category, difficulty: q.difficulty })),
  ...QUESTION_BANK_1000.slice(0, 200).map(q => ({ id: q.id, text: q.text, category: q.category, difficulty: q.difficulty })),
];

function selectQuestions(config: Config, previousLowScores: string[] = []): QuestionItem[] {
  let pool = [...ALL_QUESTIONS];

  // Source filter
  if (config.questionSource === "new") pool = pool.filter(q => !previousLowScores.includes(q.id));
  else if (config.questionSource === "weak") pool = pool.filter(q => previousLowScores.includes(q.id));
  else if (config.questionSource === "behavioral") pool = pool.filter(q => q.category === "behavioral" || q.category === "Behavioral" || q.category === "Recruiting");
  else if (config.questionSource === "technical_only") pool = pool.filter(q => q.category === "technical" || q.category === "Valuation" || q.category === "LBO" || q.category === "M&A");

  // Difficulty filter
  if (config.level === "Analyst") pool = pool.filter(q => q.difficulty === "Analyst" || q.difficulty === "Easy");
  else if (config.level === "Associate") pool = pool.filter(q => q.difficulty === "Associate" || q.difficulty === "Medium" || q.difficulty === "Analyst");

  // Interviewer type filter (unless specific source already applied)
  if (config.questionSource === "mixed") {
    if (config.interviewerType === "Technical") pool = pool.filter(q => q.category !== "behavioral" && q.category !== "Behavioral" && q.category !== "Recruiting");
    else if (config.interviewerType === "Behavioral") pool = pool.filter(q => q.category === "behavioral" || q.category === "Behavioral" || q.category === "Recruiting");
  }

  // Company-tagged (if available)
  const companyQs = pool.filter(q => q.text.toLowerCase().includes(config.company.toLowerCase().split(" ")[0]?.toLowerCase() || ""));
  if (companyQs.length >= 3) pool = [...companyQs, ...pool.filter(q => !companyQs.includes(q))];

  // Shuffle and take
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const selected = pool.slice(0, Math.min(config.numQuestions, pool.length || ALL_QUESTIONS.length));
  while (selected.length < config.numQuestions) {
    const fb = ALL_QUESTIONS[Math.floor(Math.random() * ALL_QUESTIONS.length)];
    if (!selected.find(s => s.id === fb.id)) selected.push(fb);
    if (selected.length >= config.numQuestions) break;
  }
  return selected;
}

export default function AppMockInterviewPage() {
  const { user } = useAuth();
  const isGuest = user?.isGuest;
  const [step, setStep] = useState(1);
  const [config, setConfig] = useState<Config>({ company:"", role:"", level:"Analyst", language:"English", interviewerType:"Technical", numQuestions:8, questionSource:"mixed" });
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [history, setHistory] = useState<Session[]>(() => {
    if (typeof window !== "undefined") { try { const s = localStorage.getItem("ib_mock_sessions"); return s ? JSON.parse(s) : []; } catch { return []; } }
    return [];
  });
  const [viewSession, setViewSession] = useState<Session | null>(null);
  const [configErrors, setConfigErrors] = useState<string[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder>(null!);
  const chunksRef = useRef<Blob[]>([]);
  const [recordingTime, setRecordingTime] = useState(0);
  const timerRef = useRef<NodeJS.Timeout>(null!);

  const saveHistory = (s: Session[]) => { setHistory(s); localStorage.setItem("ib_mock_sessions", JSON.stringify(s)); };

  // Get previously low-scored question IDs for "weak areas" feature
  const lowScoreIds = history.flatMap(s => s.answers.filter(a => a.score !== null && a.score < 70).map(a => a.questionId));

  const applyPreset = (p: typeof PRESETS[0]) => { setConfig({...p}); setConfigErrors([]); };
  const validateConfig = (): boolean => {
    const e: string[] = []; if (!config.company.trim()) e.push("Company required"); if (!config.role.trim()) e.push("Role required");
    setConfigErrors(e); return e.length === 0;
  };

  const goToStep2 = () => { if (!validateConfig()) return; setQuestions(selectQuestions(config, lowScoreIds)); setAnswers([]); setStep(2); };
  const startInterview = () => { setAnswers(questions.map(q => ({ questionId: q.id, transcript: "", score: null, feedback: "" }))); setCurrentQ(0); setStep(3); };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream); mediaRecorderRef.current = recorder; chunksRef.current = [];
      recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" }); stream.getTracks().forEach(t => t.stop());
        setEvaluating(true);
        try {
          const fd = new FormData(); fd.append("audio", blob, "answer.webm");
          const r = await fetch("/api/deepgram/transcribe", { method: "POST", body: fd });
          setTranscript(r.ok ? (await r.json()).transcript || "" : "Transcription unavailable.");
        } catch { setTranscript("Transcription unavailable."); }
        setEvaluating(false);
      };
      recorder.start(250); setIsRecording(true); setRecordingTime(0); setTranscript("");
      timerRef.current = setInterval(() => setRecordingTime(p => p + 1), 1000);
    } catch { alert("Microphone access denied."); }
  };
  const stopRecording = () => { mediaRecorderRef.current?.stop(); setIsRecording(false); if (timerRef.current) clearInterval(timerRef.current); };

  const submitAnswer = async () => {
    if (!transcript.trim()) return; const q = questions[currentQ]; setEvaluating(true);
    let score = 0; let feedback = "";
    try {
      const r = await fetch("/api/interviews/feedback", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify({ transcript, question: q.text, category: q.category, difficulty: q.difficulty }) });
      if (r.ok) { const d = await r.json(); if (d.feedback) { score = d.feedback.overallScore || 70; feedback = d.feedback.detailedFeedback || ""; } }
    } catch { score = 65; feedback = "Answer recorded. AI evaluation unavailable — using estimated score."; }
    const newA = [...answers]; newA[currentQ] = { questionId: q.id, transcript, score, feedback }; setAnswers(newA); setEvaluating(false);
    if (currentQ < questions.length - 1) { setCurrentQ(currentQ + 1); setTranscript(""); setIsRecording(false); }
    else finishSession(newA);
  };

  const finishSession = (finalA: Answer[]) => {
    const scored = finalA.filter(a => a.score !== null); const avg = scored.length ? Math.round(scored.reduce((s,a) => s+(a.score||0),0)/scored.length) : null;
    setOverallScore(avg);
    const s: Session = { id:Date.now().toString(36), config, questions, answers:finalA, overallScore:avg, status:finalA.filter(a=>a.transcript).length>=questions.length?"Complete":"Incomplete", date:new Date().toISOString().split("T")[0] };
    saveHistory([s, ...history]); setShowCompletion(true);
  };

  const formatTime = (s: number) => `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`;

  if (isGuest) return <div className="text-center py-20"><h2 className="text-xl font-bold mb-2">AI Mock Interview</h2><p className="text-muted-foreground mb-6">Sign in to access AI-powered mock interviews.</p><Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">Sign In</Link></div>;
  if (showCompletion) return (
    <div className="max-w-2xl space-y-6">
      <div className={cn("text-center p-8 rounded-2xl", (overallScore||0) >= 80 ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200")}>
        <div className="text-4xl mb-3">{(overallScore||0) >= 80 ? "🎉" : "📚"}</div><h2 className="text-2xl font-bold mb-2">Session Complete</h2>
        <div className={cn("text-5xl font-bold mb-2", (overallScore||0) >= 80 ? "text-green-600" : "text-amber-600")}>{overallScore}%</div>
        <p className="text-sm text-muted-foreground">{config.company} · {config.role} · {questions.length} questions</p>
      </div>
      <div className="space-y-3">{questions.map((q,i) => { const a = answers[i]; return (
        <div key={q.id} className={cn("border rounded-xl p-4", a?.score && a.score >= 80 ? "border-green-200 bg-green-50/30" : a?.score ? "border-amber-200 bg-amber-50/30" : "border-border")}>
          <div className="flex items-center gap-2 mb-1"><span className="text-xs font-bold text-muted-foreground">Q{i+1}</span><span className="text-sm font-medium">{q.text}</span></div>
          {a?.transcript && <div className="mt-2 bg-gray-950 text-gray-300 rounded-lg p-3 text-xs max-h-24 overflow-y-auto"><pre className="whitespace-pre-wrap font-sans">{a.transcript}</pre></div>}
          {a?.score !== null && <div className="mt-2 flex items-center gap-3"><StarIcon size={14} className="text-amber-500"/><span className={cn("text-sm font-bold", a.score>=80?"text-green-600":"text-amber-600")}>Score: {a.score}%</span><span className="text-xs text-muted-foreground">{a.feedback}</span></div>}
        </div>
      )})}</div>
      <div className="flex gap-3"><button onClick={()=>{setShowCompletion(false);setStep(1);setCurrentQ(0);}} className="flex-1 border border-border py-3 rounded-xl font-medium hover:bg-accent">New Session</button><Link href="/app/interviews" className="flex-1 bg-gradient-brand text-white py-3 rounded-xl font-semibold text-center hover:opacity-90">View History</Link></div>
    </div>
  );
  if (viewSession) return (
    <div className="max-w-3xl space-y-6"><button onClick={()=>setViewSession(null)} className="text-sm text-primary hover:underline">← Back</button>
      <div className="bg-white border border-border rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4"><div><h2 className="text-xl font-bold">{viewSession.config.company} · {viewSession.config.role}</h2><p className="text-sm text-muted-foreground">{viewSession.date} · {viewSession.status}</p></div>{viewSession.overallScore!==null&&<div className={cn("text-3xl font-bold",viewSession.overallScore>=80?"text-green-600":"text-amber-600")}>{viewSession.overallScore}%</div>}</div>
        {viewSession.questions.map((q,i)=>{const a=viewSession.answers[i];return<div key={q.id} className="border-t border-border py-4"><div className="flex items-center gap-2 mb-2"><span className="text-xs font-bold text-muted-foreground">Q{i+1}</span><span className="text-sm font-medium">{q.text}</span></div>{a?.transcript?<div className="ml-5 space-y-2"><div className="bg-gray-950 text-gray-300 rounded-lg p-3 text-xs"><pre className="whitespace-pre-wrap font-sans">{a.transcript}</pre></div>{a.score!==null&&<div className="flex items-center gap-3"><StarIcon size={14} className="text-amber-500"/><span className={cn("text-sm font-bold",a.score>=80?"text-green-600":"text-amber-600")}>Score: {a.score}%</span><span className="text-xs text-muted-foreground">{a.feedback}</span></div>}</div>:<p className="ml-5 text-xs text-muted-foreground">Not answered</p>}</div>})}
      </div>
    </div>
  );

  if (step === 2) return (
    <div className="max-w-2xl space-y-6"><div><h1 className="text-2xl font-bold">Review Questions</h1><p className="text-sm text-muted-foreground">{questions.length} questions · {config.questionSource} source · {config.interviewerType} focus</p></div>
      <div className="bg-white border border-border rounded-2xl p-6 space-y-2">{questions.map((q,i)=><div key={q.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0"><span className="text-xs font-bold text-muted-foreground w-6">{i+1}.</span><div><p className="text-sm font-medium">{q.text}</p><p className="text-[10px] text-muted-foreground">{q.category} · {q.difficulty}</p></div></div>)}</div>
      <div className="flex gap-3"><button onClick={()=>setStep(1)} className="flex-1 border border-border py-3 rounded-xl font-medium hover:bg-accent">← Back</button><button onClick={startInterview} className="flex-1 bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90">Start →</button></div>
    </div>
  );

  if (step === 3) { const q = questions[currentQ]; return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between"><div><span className="text-sm text-muted-foreground">Q {currentQ+1}/{questions.length}</span><h1 className="text-xl font-bold mt-1">Mock Interview</h1></div><button onClick={()=>finishSession(answers)} className="text-xs text-red-500 hover:underline">End Early</button></div>
      <div className="w-full bg-muted rounded-full h-1.5"><div className="bg-primary h-1.5 rounded-full transition-all" style={{width:`${((currentQ+1)/questions.length)*100}%`}}/></div>
      <div className="bg-white border border-border rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4"><span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.category}</span><span className="text-[10px] text-muted-foreground">{q.difficulty}</span></div>
        <h3 className="text-lg font-semibold mb-6">{q.text}</h3>
        <div className="text-center py-4"><div className={cn("w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center",isRecording?"bg-red-50 animate-pulse":evaluating?"bg-blue-50":"bg-muted/30")}><div className={cn("w-14 h-14 rounded-full flex items-center justify-center",isRecording?"bg-red-500":evaluating?"bg-blue-500":"bg-primary")}>{evaluating?<ZapIcon size={24} className="text-white"/>:<MicIcon size={24} className="text-white"/>}</div></div>
          {isRecording&&<div className="text-2xl font-mono font-bold text-red-600 mb-2">{formatTime(recordingTime)}</div>}{evaluating&&<p className="text-sm text-blue-600 font-medium">Transcribing & evaluating...</p>}{!isRecording&&!evaluating&&!transcript&&<p className="text-sm text-muted-foreground">Tap record and speak your answer</p>}</div>
        {!isRecording&&!transcript&&<button onClick={startRecording} className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700"><MicIcon size={16} className="inline mr-2"/>Start Recording</button>}{isRecording&&<button onClick={stopRecording} className="w-full bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700">Stop Recording</button>}
        {transcript&&!evaluating&&<div className="mt-4 space-y-3"><div className="bg-gray-950 text-gray-300 rounded-xl p-4 text-sm max-h-40 overflow-y-auto"><pre className="whitespace-pre-wrap font-sans">{transcript}</pre></div>
          <div className="flex gap-2"><button onClick={()=>{setTranscript("");setIsRecording(false)}} className="flex-1 border border-border py-2.5 rounded-xl text-sm hover:bg-accent">Re-record</button><button onClick={submitAnswer} disabled={!transcript.trim()} className="flex-1 bg-gradient-brand text-white py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 disabled:opacity-50">{currentQ<questions.length-1?"Submit & Next →":"Submit & Finish"}</button></div></div>}
      </div>
    </div>
  );}

  return (
    <div className="max-w-4xl space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">AI Mock Interview</h1><p className="text-sm text-muted-foreground mt-1">Practice with AI-evaluated questions tailored to your target role</p></div>
      <div className="flex items-center gap-3 text-sm">{["Configure","Review","Interview"].map((s,i)=><div key={s} className="flex items-center gap-2"><div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",step>i?"bg-green-500 text-white":step===i+1?"bg-primary text-white":"bg-muted text-muted-foreground")}>{step>i?"✓":i+1}</div><span className={step===i+1?"font-medium":"text-muted-foreground"}>{s}</span>{i<2&&<ChevronRightIcon size={14} className="text-muted-foreground"/>}</div>)}</div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-border rounded-2xl p-6">
            <h3 className="font-semibold mb-4">Configuration</h3>
            <div className="grid grid-cols-2 gap-4">
              {[{l:"Target Company *",v:config.company,k:"company"},{l:"Target Role *",v:config.role,k:"role"},{l:"Level",v:config.level,k:"level",opts:["Analyst","Associate","VP"]},{l:"Language",v:config.language,k:"language",opts:["English"]},{l:"Interviewer Type",v:config.interviewerType,k:"interviewerType",opts:["Technical","Behavioral","Mixed"]},{l:"Question Source",v:config.questionSource,k:"questionSource",opts:["mixed","new","weak","behavioral","technical_only"]},{l:"Questions",v:config.numQuestions,k:"numQuestions",opts:[4,6,8,10,12]}].map(f=>(
                <div key={f.k}><label className="text-xs text-muted-foreground block mb-1">{f.l}</label>
                  {f.opts?<select value={String(f.v)} onChange={e=>setConfig({...config,[f.k]:f.k==="numQuestions"?Number(e.target.value):e.target.value})} className="w-full border border-border rounded-lg px-3 py-2 text-sm">{f.opts.map(o=><option key={String(o)} value={String(o)}>{String(o)}</option>)}</select>
                  :<input value={String(f.v)} onChange={e=>setConfig({...config,[f.k]:e.target.value})} className="w-full border border-border rounded-lg px-3 py-2 text-sm" placeholder={`Enter ${f.l.replace(" *","")}`}/>}
                </div>
              ))}
            </div>
            {configErrors.length>0&&<div className="mt-3 text-xs text-red-600 bg-red-50 rounded-lg p-2">{configErrors.join(". ")}</div>}
            <button onClick={goToStep2} className="mt-4 w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90">Continue →</button>
          </div>
          <div><h3 className="font-semibold mb-3">Quick Presets</h3><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{PRESETS.map((p,i)=><button key={i} onClick={()=>applyPreset(p)} className={cn("text-left border rounded-xl p-4 hover:border-primary/30 transition-all",config.company===p.company&&config.role===p.role?"border-primary bg-primary/[0.02] ring-1 ring-primary":"border-border")}><div className="font-medium text-sm">{p.company} · {p.role}</div><div className="text-xs text-muted-foreground mt-1">{p.level} · {p.interviewerType} · {p.questionSource} · {p.numQuestions}Q</div></button>)}</div></div>
        </div>
        <div className="space-y-4"><div className="bg-white border border-border rounded-xl p-5"><h3 className="font-semibold mb-3">History</h3>{history.length===0?<p className="text-sm text-muted-foreground">No sessions yet.</p>:history.slice(0,4).map(s=><button key={s.id} onClick={()=>setViewSession(s)} className="block w-full text-left border-b border-border last:border-0 pb-3 mb-3 last:pb-0 last:mb-0"><div className="flex items-center justify-between"><div><div className="text-sm font-medium">{s.config.company} · {s.config.role}</div><div className="text-xs text-muted-foreground">{s.date}</div></div>{s.overallScore!==null?<span className={cn("text-sm font-bold",s.overallScore>=80?"text-green-600":"text-amber-600")}>{s.overallScore}%</span>:<span className="text-xs text-muted-foreground">Incomplete</span>}</div></button>)}</div></div>
      </div>
    </div>
  );
}

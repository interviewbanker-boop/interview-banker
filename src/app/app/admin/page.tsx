"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { QUIZZES } from "@/lib/quizData";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUESTIONS as SELF_TEST_QUESTIONS } from "@/lib/selfTestData";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<string>("overview");
  const stats = { totalQuestions: FINANCE_QUESTIONS.length + SELF_TEST_QUESTIONS.length, totalQuizzes: QUIZZES.length, totalQuizQuestions: QUIZZES.reduce((s,q)=>s+q.questions.length,0), categories: [...new Set(FINANCE_QUESTIONS.map(q=>q.category))].length };

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Admin Panel</h1><p className="text-sm text-muted-foreground mt-1">Question bank · Quiz management · Analytics</p></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[{label:"Interview Questions",value:stats.totalQuestions,color:"text-blue-600"},{label:"Quizzes",value:stats.totalQuizzes,color:"text-purple-600"},{label:"Quiz Questions",value:stats.totalQuizQuestions,color:"text-green-600"},{label:"Categories",value:stats.categories,color:"text-amber-600"}].map(s=><div key={s.label} className="bg-white border border-border rounded-xl p-5"><div className="flex items-center gap-2 mb-2"><span className="text-xs text-muted-foreground">{s.label}</span></div><div className={`text-2xl font-bold ${s.color}`}>{s.value}</div></div>)}
      </div>
      <div className="flex gap-1 bg-muted/50 rounded-xl p-1 w-fit overflow-x-auto">
        {["overview","questions","quizzes"].map(t=><button key={t} onClick={()=>setActiveTab(t)} className={cn("px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors",activeTab===t?"bg-white text-foreground shadow-sm":"text-muted-foreground hover:text-foreground")}>{{overview:"Overview",questions:"Question Bank",quizzes:"Quiz Management"}[t]}</button>)}
      </div>
      {activeTab==="overview"&&<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-border rounded-2xl p-6"><h3 className="font-semibold mb-4">Question Distribution</h3><div className="space-y-3">{["behavioral","technical","case","brainteaser","industry"].map(cat=>{const count=FINANCE_QUESTIONS.filter(q=>q.category===cat).length;return<div key={cat} className="flex items-center gap-3"><span className="text-sm w-24 text-muted-foreground">{{behavioral:"Behavioral",technical:"Technical",case:"Case Studies",brainteaser:"Brain Teasers",industry:"Industry"}[cat]}</span><div className="flex-1 bg-muted rounded-full h-2"><div className="bg-primary h-2 rounded-full" style={{width:`${(count/FINANCE_QUESTIONS.length)*100}%`}}/></div><span className="text-sm font-medium w-8 text-right">{count}</span></div>})}</div></div>
        <div className="bg-white border border-border rounded-2xl p-6"><h3 className="font-semibold mb-4">Quiz Overview</h3><div className="space-y-3">{QUIZZES.map(q=><div key={q.id} className="flex items-center justify-between py-2 border-b border-border last:border-0"><div><div className="text-sm font-medium">{q.name}</div><div className="text-xs text-muted-foreground">{q.questions.length} questions · Pass: {q.passingScore}%</div></div><Link href={`/app/quizzes/${q.id}`} className="text-xs text-primary font-medium hover:underline">Preview</Link></div>)}</div></div>
      </div>}
      {activeTab==="questions"&&<div className="bg-white border border-border rounded-2xl overflow-hidden"><div className="p-6 border-b border-border"><h3 className="font-semibold">Question Bank ({FINANCE_QUESTIONS.length} questions)</h3></div><div className="overflow-x-auto max-h-[500px] overflow-y-auto"><table className="w-full text-sm"><thead className="bg-muted/30 sticky top-0"><tr>{["ID","Question","Category","Difficulty"].map(h=><th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground">{h}</th>)}</tr></thead><tbody>{FINANCE_QUESTIONS.slice(0,50).map(q=><tr key={q.id} className="border-t border-border hover:bg-muted/10"><td className="p-3 text-xs font-mono">{q.id}</td><td className="p-3 text-xs max-w-md truncate">{q.text}</td><td className="p-3"><span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full whitespace-nowrap">{q.category}</span></td><td className="p-3 text-xs text-muted-foreground">{q.difficulty}</td></tr>)}</tbody></table></div></div>}
      {activeTab==="quizzes"&&<div className="bg-white border border-border rounded-2xl overflow-hidden"><div className="p-6 border-b border-border"><h3 className="font-semibold">Quiz Management ({QUIZZES.length} quizzes)</h3></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-muted/30"><tr>{["ID","Name","Category","Questions","Pass","Difficulty"].map(h=><th key={h} className="text-left p-3 text-xs font-semibold text-muted-foreground">{h}</th>)}</tr></thead><tbody>{QUIZZES.map(q=><tr key={q.id} className="border-t border-border hover:bg-muted/10"><td className="p-3 text-xs font-mono">{q.id}</td><td className="p-3 text-sm font-medium">{q.name}</td><td className="p-3 text-xs text-muted-foreground">{q.category}</td><td className="p-3 text-xs">{q.questions.length}</td><td className="p-3 text-xs">{q.passingScore}%</td><td className="p-3 text-xs text-muted-foreground">{q.difficulty}</td></tr>)}</tbody></table></div></div>}
    </div>
  );
}

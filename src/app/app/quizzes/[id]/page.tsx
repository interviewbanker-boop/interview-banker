"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { QUIZZES } from "@/lib/quizData";
import { cn } from "@/lib/utils";

export default function TakeQuizPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const quiz = QUIZZES.find((q) => q.id === id);
  // Start with the deterministic order so the server render and the first client paint
  // match; shuffle AFTER mount (Math.random() in a useState initializer runs differently
  // on server vs client and causes a hydration mismatch).
  const [shuffled, setShuffled] = useState(() => quiz ? quiz.questions : []);
  useEffect(() => { if (quiz) setShuffled([...quiz.questions].sort(() => Math.random() - 0.5)); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [answers, setAnswers] = useState<number[]>(new Array(shuffled.length).fill(-1));
  const [submitted, setSubmitted] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);

  if (!quiz) return <div className="text-center py-20"><h2 className="text-xl font-bold mb-2">Quiz Not Found</h2><Link href="/app/quizzes" className="text-primary hover:underline text-sm">Back to Quizzes</Link></div>;

  const answerQ = (i: number) => { if (submitted) return; const a = [...answers]; a[currentQ] = i; setAnswers(a); };
  const submitQuiz = () => { let c = 0; shuffled.forEach((q, i) => { if (answers[i] === q.correctIndex) c++; }); setScore(Math.round((c/shuffled.length)*100)); setSubmitted(true); };
  const unanswered = answers.filter(a => a === -1).length;
  const q = shuffled[currentQ];

  if (submitted) {
    const passed = score >= quiz.passingScore;
    return <div className="max-w-2xl space-y-6">
      <div className={cn("text-center p-8 rounded-2xl", passed?"bg-green-50 border border-green-200":"bg-amber-50 border border-amber-200")}><div className="text-4xl mb-3">{passed?"🎉":"📚"}</div><h2 className="text-2xl font-bold mb-2">{passed?"Congratulations!":"Keep Practicing!"}</h2><div className={cn("text-5xl font-bold mb-2", passed?"text-green-600":"text-amber-600")}>{score}%</div><p className="text-sm text-muted-foreground">Pass: {quiz.passingScore}% · {shuffled.length} questions</p></div>
      <div className="space-y-3">{shuffled.map((q,i)=>{const c=answers[i]===q.correctIndex;return<div key={q.id} className={cn("border rounded-xl p-4",c?"border-green-200 bg-green-50/50":"border-red-200 bg-red-50/50")}><div className="flex items-center gap-2 mb-2"><span className={c?"text-green-600":"text-red-500"}>{c?"✓":"✗"}</span><span className="text-sm font-medium">{q.text}</span></div>{!c&&<div className="text-xs text-muted-foreground ml-6">Correct: <span className="text-green-600 font-medium">{q.options[q.correctIndex]}</span><p className="mt-1">{q.explanation}</p></div>}</div>})}</div>
      <div className="flex gap-3"><button onClick={()=>{setSubmitted(false);setAnswers(new Array(shuffled.length).fill(-1));setCurrentQ(0);}} className="flex-1 border border-border py-3 rounded-xl font-medium hover:bg-accent">Retake Quiz</button><Link href="/app/quizzes" className="flex-1 bg-gradient-brand text-white py-3 rounded-xl font-medium text-center hover:opacity-90">Back to Quizzes</Link></div>
    </div>;
  }

  return <div className="max-w-2xl space-y-6">
    <div className="flex items-center justify-between"><div><Link href="/app/quizzes" className="text-sm text-muted-foreground hover:text-foreground">← Quizzes</Link><h1 className="text-xl font-bold mt-1">{quiz.name}</h1></div><div className="text-right text-sm text-muted-foreground"><div>Q {currentQ+1}/{shuffled.length}</div><div>Unanswered: {unanswered}</div></div></div>
    <div className="w-full bg-muted rounded-full h-1.5"><div className="bg-primary h-1.5 rounded-full transition-all" style={{width:`${((currentQ+1)/shuffled.length)*100}%`}}/></div>
    <div className="bg-white border border-border rounded-2xl p-8"><h3 className="text-lg font-semibold my-4">{q.text}</h3><div className="space-y-3">{q.options.map((opt,i)=><button key={i} onClick={()=>answerQ(i)} className={cn("w-full p-4 text-left rounded-xl border-2 transition-all",answers[currentQ]===i?"border-primary bg-primary/5":"border-border hover:border-primary/30")}><span className="font-medium text-sm">{String.fromCharCode(65+i)}. {opt}</span></button>)}</div></div>
    <div className="flex gap-3"><button onClick={()=>setCurrentQ(Math.max(0,currentQ-1))} disabled={currentQ===0} className="border border-border px-6 py-3 rounded-xl font-medium disabled:opacity-30 hover:bg-accent">Previous</button>{currentQ<shuffled.length-1?<button onClick={()=>setCurrentQ(currentQ+1)} className="flex-1 bg-primary text-white py-3 rounded-xl font-medium hover:opacity-90">Next →</button>:<button onClick={submitQuiz} disabled={unanswered>0} className="flex-1 bg-green-600 text-white py-3 rounded-xl font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed">{unanswered>0?`${unanswered} unanswered`:"Submit Answers"}</button>}</div>
  </div>;
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { QUIZZES } from "@/lib/quizData";
import { ArrowRightIcon } from "@/components/icons";

export default function QuizzesPage() {
  const [quizzes] = useState(()=>QUIZZES.map(({id,name,description,category,estimatedTime,passingScore,difficulty,questions})=>({id,name,description,category,estimatedTime,passingScore,difficulty,questionCount:questions.length})));
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Finance Knowledge Quizzes</h1><p className="text-sm text-muted-foreground mt-1">7 quizzes, 125+ questions to test your finance expertise</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quizzes.map(q=><Link key={q.id} href={`/app/quizzes/${q.id}`} className="bg-white border border-border rounded-2xl p-6 hover:border-primary/30 hover:shadow-md transition-all group">
          <div className="flex items-center justify-between mb-4"><span className="text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">{q.category}</span><span className="text-xs text-muted-foreground">{q.estimatedTime}</span></div>
          <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">{q.name}</h3>
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{q.description}</p>
          <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{q.questionCount} questions · Pass: {q.passingScore}%</span><span className="inline-flex items-center gap-1 text-primary font-medium">Start <ArrowRightIcon size={12}/></span></div>
        </Link>)}
      </div>
    </div>
  );
}

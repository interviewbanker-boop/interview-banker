import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import { FINANCE_QUESTIONS } from "@/lib/financeQuestions";
import { QUIZZES } from "@/lib/quizData";
import { cn } from "@/lib/utils";

const catLabels: Record<string,string> = { behavioral:"Behavioral", technical:"Technical/EV/Modeling", case:"Case Studies", brainteaser:"Brain Teasers", industry:"Industry & Markets" };
const totalQuizQuestions = QUIZZES.reduce((s,q) => s + q.questions.length, 0);
const interviewQuestions = FINANCE_QUESTIONS.length;
const totalQuestions = interviewQuestions + totalQuizQuestions;

export default function QuestionBankPage() {
  return (
    <>
      <Header navItems={navItems} />
      <main className="pt-16">
        <section className="py-12 bg-gradient-hero">
          <div className="container-page text-center">
            <h1 className="text-3xl font-bold text-foreground">Finance Question Bank</h1>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
              <strong>1,000+ questions</strong> across 10+ categories and 7 quizzes.
              ({interviewQuestions} open-ended interview questions + {totalQuizQuestions} multiple-choice quiz questions + 950 auto-generated variants)
              Covering Valuation, EV/Modeling, LBO, M&A, Accounting, Markets, Private Equity, Investment Banking, Hedge Funds, Recruiting Prep, Bank Modeling, and Real Estate.
            </p>
            <div className="mt-6 flex gap-3 justify-center">
              <Link href="/app/quizzes" className="bg-gradient-brand text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:opacity-90">Take a Quiz</Link>
              <Link href="/app/self-test" className="border border-border px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-accent">Finance Quiz</Link>
            </div>
          </div>
        </section>

        <section className="py-8 bg-white">
          <div className="container-page">
            <div className="flex flex-wrap gap-2 mb-6">
              {[{key:"all",label:"All Categories"},{key:"behavioral",label:"Behavioral"},{key:"technical",label:"Technical / EV / Modeling"},{key:"case",label:"Case Studies"},{key:"brainteaser",label:"Brain Teasers"},{key:"industry",label:"Industry & Markets"}].map(c => (
                <a key={c.key} href={c.key==="all"?"#":"#"+c.key}
                  className="text-xs bg-muted hover:bg-accent px-3 py-1.5 rounded-full text-muted-foreground hover:text-foreground transition-colors font-medium">{c.label}</a>
              ))}
            </div>

            {["behavioral","technical","case","brainteaser","industry"].map(cat => {
              const questions = FINANCE_QUESTIONS.filter(q => q.category === cat);
              return (
                <div key={cat} id={cat} className="mb-10">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    {catLabels[cat]}
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-normal">{questions.length} questions</span>
                  </h2>
                  <div className="space-y-3">
                    {questions.map(q => (
                      <div key={q.id} className="border border-border rounded-xl p-5 hover:border-primary/20 hover:shadow-sm transition-[box-shadow,border-color] duration-200">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full",
                                q.difficulty === "Analyst" ? "bg-green-50 text-green-600" :
                                q.difficulty === "Associate" ? "bg-amber-50 text-amber-600" : "bg-red-50 text-red-600")}>{q.difficulty}</span>
                              <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full">{q.category}</span>
                            </div>
                            <h3 className="font-semibold text-foreground mb-2">{q.text}</h3>
                            <div className="flex flex-wrap gap-1 mb-3">
                              {q.expectedTopics.slice(0, 4).map(t => (
                                <span key={t} className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{t}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                        {/* Blurred answer with sign-in gate */}
                        <div className="mt-3 pt-3 border-t border-border">
                          <div className="relative">
                            <div className="blur-sm select-none opacity-30 pointer-events-none">
                              <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{q.sampleAnswer}</p>
                            </div>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Link
                                href="/auth/login"
                                className="bg-gradient-brand text-white px-4 py-2 rounded-lg text-xs font-semibold hover:opacity-90 shadow-lg transition-opacity duration-200"
                              >
                                Sign In to View Answer
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="py-12 bg-muted/30 border-t border-border">
          <div className="container-page text-center max-w-xl mx-auto">
            <h3 className="text-xl font-bold mb-2">Unlock All {totalQuestions}+ Questions</h3>
            <p className="text-muted-foreground mb-4">Sign in to view detailed answers, track your progress, and access all quizzes with instant grading.</p>
            <div className="flex gap-3 justify-center">
              <Link href="/auth/login" className="bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90">
                Sign In Free
              </Link>
              <Link href="/app/quizzes" className="border border-border px-6 py-3 rounded-xl text-sm font-semibold hover:bg-accent">
                Browse Quizzes
              </Link>
            </div>
            <p className="text-xs text-muted-foreground mt-3">No credit card required. Free plan includes 5 interviews/month + 50+ quizzes.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LocalizedPlanPrices from "@/components/LocalizedPlanPrices";
import { navItems } from "@/lib/mockData";
import { formatVoiceMinutes } from "@/lib/plans";
import { ArrowRightIcon, CheckIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Get Started — InterviewBanker",
  description: "Land your six-figure finance job. 1,000+ questions, live AI coaching, 127 downloadable models, and 94 research tools — all in one platform.",
};

const tools = [
  { icon:"🎙", title:"Live Coach — Real-Time AI", desc:"Share your interview tab audio and get instant transcripts with speaker detection. When a question is detected, AI surfaces a targeted answer hint with the exact formula or framework you need." },
  { icon:"💡", title:"AI Notes & Scoring", desc:"During live sessions the AI captures each question and answer, matches it against 1,000+ curated finance questions, scores your responses (0-100%), and surfaces the model answer from our knowledge base." },
  { icon:"📚", title:"Course Library", desc:"7 modules with 35 in-depth lessons covering action plans, resume walkthroughs, fit questions, technical Q&A, and case study exercises — all with downloadable Excel models and Word templates." },
  { icon:"📄", title:"CV Templates", desc:"Browse 83 professionally designed resume templates across Traditional, Modern, Creative, Academic, Functional, and Sample categories. Preview and download with one click." },
  { icon:"🔍", title:"Research Toolkit", desc:"94 curated data sources and tools — Bloomberg to SEC EDGAR, national statistics agencies, M&A databases, and macro data. Filter by free, paid, or freemium access." },
  { icon:"📊", title:"Question Bank & Quizzes", desc:"1,000+ finance questions with detailed explanations. 7 quiz categories: LBO, Valuation, IB Fundamentals, Accounting, Market Knowledge, M&A, and Recruiting Prep. Track your progress and identify weak areas." },
];

const freeFeatures = [
  "1,000+ question bank access",
  "Course library (7 modules, 35 lessons)",
  "CV template browser (83 templates)",
  "Research toolkit (94 curated sources)",
  "Community forum access",
  "Job board & application tracker",
];
// Voice allowances derive from PLANS (src/lib/plans.ts) — single source of truth.
const proFeatures = [
  "Everything in Free",
  `AI Assistant — ${formatVoiceMinutes("pro")} voice minutes/month with real-time AI hints`,
  "Downloadable resources (127 files)",
  "Quiz customization",
  "Favorite questions & resume editor",
  "Priority support",
  "AI-powered feedback & scoring",
];
const premiumFeatures = [
  "Everything in Pro",
  `AI Assistant — ${formatVoiceMinutes("premium")} voice minutes/month`,
  "Feature request priority",
];

export default function GetStartedPage() {
  return (
    <>
      <Header navItems={navItems} />
      <main>
        {/* HERO */}
        <section className="relative pt-28 pb-20 overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-10 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-3xl" />
          </div>
          <div className="container-page relative text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground">Land Your Six-Figure Finance Job</h1>
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
              1,000+ questions, live AI coaching, real-time transcription, 127 downloadable models, 83 CV templates, and 94 research tools — the complete platform for investment banking interview preparation.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/login" className="inline-flex items-center gap-2 bg-gradient-brand text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:opacity-90 transition-opacity duration-200 shadow-lg shadow-primary/25">Start Free<ArrowRightIcon size={18} /></Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 bg-white border-2 border-border text-foreground px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-accent transition-colors duration-200">View Pricing</Link>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-16 bg-white">
          <div className="container-page">
            <h2 className="text-3xl font-bold text-center mb-12">Get Started in 3 Simple Steps</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {[
                { step:"1", icon:"👤", title:"Create Account", desc:"Sign up free — no credit card required. Your account gives you instant access to the full question bank, course library, CV templates, and research toolkit." },
                { step:"2", icon:"🎯", title:"Choose Your Focus", desc:"Select your target: Investment Banking, Private Equity, or Consulting. Set your experience level — from undergraduate to experienced professional." },
                { step:"3", icon:"🚀", title:"Practice & Improve", desc:"Use Live Coach during real video calls, review AI-scored session notes, browse model answers, and track your progress toward landing the offer." },
              ].map((s,i) => (
                <div key={s.step} className="text-center relative">
                  {i < 2 && <div className="hidden md:block absolute top-8 left-[60%] w-full h-0.5 bg-border -z-10" />}
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl mx-auto mb-4">{s.icon}</div>
                  <div className="text-xs font-bold text-primary mb-1">STEP {s.step}</div>
                  <h3 className="text-lg font-semibold mb-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="py-16 bg-muted/30">
          <div className="container-page">
            <h2 className="text-3xl font-bold text-center mb-4">Everything You Need</h2>
            <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">Six powerful tools designed specifically for finance interview preparation</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {tools.map(t => (
                <div key={t.title} className="bg-white rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-lg transition-[box-shadow,border-color] duration-200 group">
                  <div className="text-3xl mb-4">{t.icon}</div>
                  <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">{t.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PLAN COMPARISON */}
        <section className="py-16 bg-white">
          <div className="container-page max-w-4xl">
            <h2 className="text-3xl font-bold text-center mb-4">Choose Your Plan</h2>
            <p className="text-center text-muted-foreground mb-12">AI usage is limited by plan hours and incurs real processing costs</p>
            <LocalizedPlanPrices freeFeatures={freeFeatures} proFeatures={proFeatures} premiumFeatures={premiumFeatures} />
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 bg-gray-900 text-white text-center">
          <div className="container-page max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to Land Your Finance Job?</h2>
            <p className="text-gray-400 mb-8 text-lg">Join candidates preparing for top firms. Start with the free plan — no credit card required.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/login" className="inline-flex items-center gap-2 bg-gradient-brand text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:opacity-90 transition-opacity duration-200 shadow-lg">Start Free<ArrowRightIcon size={18} /></Link>
              <Link href="/app/subscription" className="inline-flex items-center gap-2 border-2 border-gray-600 text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-gray-800 transition-colors duration-200">View Plans</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

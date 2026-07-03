import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import { ArrowRightIcon, DownloadIcon, StarIcon, CheckIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "Get Started — InterviewBanker",
  description: "Master finance interviews with AI-powered practice, feedback, and analytics. Start free in minutes.",
};

const tools = [
  { icon:"🎤", title:"Record Interviews", desc:"Practice with real finance interview questions. Record audio, get instant transcription, and receive AI-powered feedback on your performance." },
  { icon:"📝", title:"Practice Quizzes", desc:"100+ finance quizzes covering LBO, DCF, valuation, M&A, and more. Track your progress and identify weak areas." },
  { icon:"📄", title:"Interview Notes", desc:"Take detailed notes during practice with rich text editor. Create templates, tag notes, link to interviews, and export as PDF/Word." },
  { icon:"🤖", title:"AI Finance Assistant", desc:"Ask any finance question. Get instant answers with 200+ FAQ entries and Claude AI for complex questions." },
  { icon:"📊", title:"Track Progress", desc:"Monitor your improvement over time. View statistics, identify patterns, and focus on what matters most." },
  { icon:"🏦", title:"Company-Specific Prep", desc:"Prepare for top banks: Goldman Sachs, JPMorgan, Morgan Stanley, Evercore, and more." },
];

const freeFeatures = ["5 interviews/month","50+ practice quizzes","10 interview notes","AI finance chatbot (basic)","Basic analytics","Community support"];
const proFeatures = ["Unlimited interviews","All quizzes & question bank","Unlimited notes","Advanced AI feedback & scoring","Advanced analytics & progress tracking","Priority support","Export notes (PDF/Word/Markdown)","Share & collaborate with peers","Company-specific question packs","Custom knowledge base"];

export default function GetStartedPage() {
  return (
    <>
      <Header navItems={navItems} />
      <main>
        {/* SECTION 1: HERO */}
        <section className="relative pt-28 pb-20 overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-10 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-3xl" />
          </div>
          <div className="container-page relative text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground">Master Finance Interviews</h1>
            <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">Practice, learn, and get expert AI feedback. The complete platform for investment banking, private equity, and finance interview preparation.</p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/login" className="inline-flex items-center gap-2 bg-gradient-brand text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:opacity-90 transition-all shadow-lg shadow-primary/25">Start Free<ArrowRightIcon size={18} /></Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 bg-white border-2 border-border text-foreground px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-accent transition-all">View Pricing</Link>
            </div>
          </div>
        </section>

        {/* SECTION 2: HOW TO ACCESS */}
        <section className="py-16 bg-white">
          <div className="container-page">
            <h2 className="text-3xl font-bold text-center mb-12">Get Started in 3 Simple Steps</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              {[
                { step:"1", icon:"👤", title:"Sign Up", desc:"Create a free account with your email. No credit card required — start practicing immediately." },
                { step:"2", icon:"🎯", title:"Choose Your Path", desc:"Select your target role and level: Investment Banking Analyst, PE Associate, or VP. We'll customize questions for you." },
                { step:"3", icon:"🚀", title:"Start Practicing", desc:"Record mock interviews, take quizzes, create notes, and get AI-powered feedback on every response." },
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

        {/* SECTION 3: TOOLS & FEATURES */}
        <section className="py-16 bg-muted/30">
          <div className="container-page">
            <h2 className="text-3xl font-bold text-center mb-4">Everything You Need</h2>
            <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">Six powerful tools designed specifically for finance interview preparation</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {tools.map(t => (
                <div key={t.title} className="bg-white rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-lg transition-all group">
                  <div className="text-3xl mb-4">{t.icon}</div>
                  <h3 className="font-semibold text-lg mb-2 group-hover:text-primary transition-colors">{t.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: WHAT'S INCLUDED */}
        <section className="py-16 bg-white">
          <div className="container-page max-w-4xl">
            <h2 className="text-3xl font-bold text-center mb-4">What's Included</h2>
            <p className="text-center text-muted-foreground mb-12">Compare plans and choose what works for you</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="border-2 border-border rounded-2xl p-8">
                <h3 className="text-xl font-bold mb-2">Free Plan</h3>
                <p className="text-sm text-muted-foreground mb-6">Get started with essential tools at no cost</p>
                <ul className="space-y-3">
                  {freeFeatures.map(f => (
                    <li key={f} className="flex items-center gap-3 text-sm">
                      <CheckIcon size={16} className="text-green-500 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/auth/login" className="mt-8 block text-center w-full border-2 border-primary text-primary py-3 rounded-xl font-semibold hover:bg-primary/5 transition-colors">Start Free</Link>
              </div>
              <div className="border-2 border-primary bg-primary/[0.02] rounded-2xl p-8 relative">
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-4 py-1 rounded-full">RECOMMENDED</span>
                <h3 className="text-xl font-bold mb-2">Pro & Premium</h3>
                <p className="text-sm text-muted-foreground mb-6">Unlock the full platform for serious preparation</p>
                <ul className="space-y-3">
                  {proFeatures.map(f => (
                    <li key={f} className="flex items-center gap-3 text-sm">
                      <CheckIcon size={16} className="text-primary shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/pricing" className="mt-8 block text-center w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity">View Plans</Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: CTA FOOTER */}
        <section className="py-20 bg-gray-900 text-white text-center">
          <div className="container-page max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Ready to Master Finance Interviews?</h2>
            <p className="text-gray-400 mb-8 text-lg">Join thousands of candidates preparing for top finance roles. Start your journey today.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/login" className="inline-flex items-center gap-2 bg-gradient-brand text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:opacity-90 transition-all shadow-lg">Start Free Trial<ArrowRightIcon size={18} /></Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 border-2 border-gray-600 text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-gray-800 transition-all">View Pricing</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

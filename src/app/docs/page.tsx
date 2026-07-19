import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import { formatVoiceMinutes } from "@/lib/plans";
import { ProPriceLabel, PremiumPriceLabel } from "@/components/LocalizedPlanPrices";

const sections = [
  { id:"overview", title:"Platform Overview", icon:"🏦" },
  { id:"getting-started", title:"Getting Started", icon:"🚀" },
  { id:"live-coach", title:"Live Coach", icon:"🎙️" },
  { id:"question-bank", title:"Question Bank & Quizzes", icon:"📝" },
  { id:"application-tracker", title:"Application Tracker", icon:"📋" },
  { id:"community", title:"Community Forum", icon:"💬" },
  { id:"ai-assistant", title:"AI Assistant", icon:"🤖" },
  { id:"help-assistant", title:"Help Assistant", icon:"💡" },
  { id:"pricing", title:"Plans & Pricing", icon:"⭐" },
];

export default function DocsPage() {
  return <>
    <Header navItems={navItems} />
    <main className="pt-24 pb-16">
      <div className="container-page max-w-4xl">
        <h1 className="text-3xl font-bold text-foreground mb-2">Documentation</h1>
        <p className="text-muted-foreground mb-10">Everything you need to know about InterviewBanker — your AI-powered finance interview preparation platform.</p>

        {/* Quick nav */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-12">
          {sections.map(s => <a key={s.id} href={`#${s.id}`} className="flex items-center gap-2 p-3 border border-border rounded-xl hover:border-primary/30 hover:bg-accent transition-[background-color,border-color] duration-200 text-sm"><span>{s.icon}</span><span className="font-medium">{s.title}</span></a>)}
        </div>

        <div className="space-y-16">
          {/* Overview */}
          <section id="overview">
            <h2 className="text-2xl font-bold mb-4">🏦 Platform Overview</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              InterviewBanker is an AI-powered interview preparation platform built for investment banking, private equity, and finance career candidates. Practice with a database of 1,000+ finance questions, get AI-scored feedback on your answers in live sessions, take timed quizzes, get real-time coaching with Live Coach, track job applications, and participate in a community forum — all with no downloads required.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm text-muted-foreground">
              {["1,000+ questions","7 quiz categories","AI-scored practice answers","Live Coach with AI hints","127 downloadable files","83 CV templates","94 research tools","Course library (35 lessons)"].map(f => <div key={f} className="bg-muted/30 rounded-lg px-3 py-2 text-center text-xs font-medium">{f}</div>)}
            </div>
          </section>

          {/* Getting Started */}
          <section id="getting-started">
            <h2 className="text-2xl font-bold mb-4">🚀 Getting Started</h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p><strong>1. Create an Account:</strong> Visit the <Link href="/auth/login" className="text-primary hover:underline">Sign In page</Link>, select Create Account, and fill in your email, username, password, and country. Accept the terms and verify your email. No credit card required for the Free plan.</p>
              <p><strong>2. Set Your Preferences:</strong> Navigate to <Link href="/app/settings/general" className="text-primary hover:underline">General Settings</Link> to set your target industry, target level, difficulty, and notification preferences. These auto-fill into quizzes and practice sessions.</p>
              <p><strong>3. Explore the Dashboard:</strong> Your <Link href="/app" className="text-primary hover:underline">Dashboard</Link> shows practice sessions, applications, quizzes taken, and your average score. Use the sidebar to navigate between features.</p>
              <p><strong>4. Start Practicing:</strong> Begin with the <Link href="/app/self-test" className="text-primary hover:underline">Finance Quiz</Link> to assess your knowledge, browse the <Link href="/app/resources?tab=question-bank" className="text-primary hover:underline">Question Bank</Link> with 1,000+ questions, then launch a <Link href="/app/ai-assistant" className="text-primary hover:underline">Live Coach session</Link> for real-time, AI-scored practice.</p>
            </div>
          </section>

          {/* Live Coach */}
          <section id="live-coach">
            <h2 className="text-2xl font-bold mb-4">🎙️ Live Coach</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Real-time AI interview coaching. Capture browser audio (tab, mic, or both), get live transcription, and receive instant AI hints when interview questions are detected.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>Real-Time Transcription:</strong> Live speech-to-text via Deepgram with speaker diarization</p>
              <p>✅ <strong>AI Hints:</strong> AI generates answer suggestions when questions are detected</p>
              <p>✅ <strong>Automated Notes:</strong> AI-generated notes on your responses for post-session review</p>
              <p>✅ <strong>Language:</strong> English transcription (Deepgram nova-3)</p>
              <p>✅ <strong>Audio Sources:</strong> Tab audio, microphone, or both simultaneously</p>
              <p>✅ <strong>Session Saving:</strong> Full transcripts, hints, and notes saved automatically</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/ai-assistant" className="underline">/app/ai-assistant</Link> → Launch Live Coach</p>
            </div>
          </section>

          {/* Question Bank & Quizzes */}
          <section id="question-bank">
            <h2 className="text-2xl font-bold mb-4">📝 Question Bank & Quizzes</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Browse 1,000+ finance interview questions across 15 categories. Take timed quizzes with configurable difficulty, category, region, and question count.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>Question Bank:</strong> 1,000+ questions across Valuation, LBO, M&A, Accounting, Markets, Private Equity, Investment Banking, Hedge Funds, Private Credit, Fintech, Blockchain, Project Finance, and more</p>
              <p>✅ <strong>Filters:</strong> Category, difficulty, region, and full-text search</p>
              <p>✅ <strong>Favorites:</strong> Star questions to build your personal study set</p>
              <p>✅ <strong>Finance Quiz:</strong> Timed tests with 5-100 questions across all categories, auto-graded with explanations</p>
              <p>✅ <strong>Quiz History:</strong> Score tracking with average, best score, and per-test details</p>
              <p className="mt-2 text-primary font-medium">Question Bank: <Link href="/app/resources?tab=question-bank" className="underline">/app/resources?tab=question-bank</Link> · Quiz: <Link href="/app/self-test" className="underline">/app/self-test</Link></p>
            </div>
          </section>

          {/* Application Tracker */}
          <section id="application-tracker">
            <h2 className="text-2xl font-bold mb-4">📋 Application Tracker</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Track your job applications through every stage of the recruitment pipeline. Add applications manually or save them from the Job Board.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>8 Status Stages:</strong> Saved → Applied → Interviewing → Offer Received → Accepted / Rejected / Withdrawn / Completed</p>
              <p>✅ <strong>Interview Stage Tracking:</strong> Set phone screen, first round, Superday, technical round, etc.</p>
              <p>✅ <strong>AI Assistant Integration:</strong> Launch AI Assistant pre-filled with company and stage when status is Interviewing</p>
              <p>✅ <strong>Feedback Sharing:</strong> Write post-interview feedback and share it to the Community forum</p>
              <p>✅ <strong>Stats Dashboard:</strong> Total, active, offers, and completed counts with pipeline visualization</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/recruitment-progress" className="underline">/app/recruitment-progress</Link></p>
            </div>
          </section>

          {/* Community Forum */}
          <section id="community">
            <h2 className="text-2xl font-bold mb-4">💬 Community Forum</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">A discussion forum for finance interview preparation. Browse posts across 14 categories, ask questions, share experiences, and vote on content.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>14 Categories:</strong> Valuation, LBO, M&A, Accounting, Markets, IB, PE, Hedge Funds, Career/Recruiting, Technical, Behavioral, Interview Experience, Resume/CV, General</p>
              <p>✅ <strong>Voting:</strong> Like/dislike posts and replies</p>
              <p>✅ <strong>Sorting:</strong> Newest, Most Liked, Most Replies, Unanswered, Most Discussed</p>
              <p>✅ <strong>Rich Posts:</strong> Title, body, category, and tags for every post</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/resources?tab=community" className="underline">/app/resources?tab=community</Link></p>
            </div>
          </section>

          {/* AI Assistant */}
          <section id="ai-assistant">
            <h2 className="text-2xl font-bold mb-4">🤖 AI Assistant</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Configure and launch AI-powered interview practice. Pick your interview stage and target company, then enter Live Coach for real-time practice with AI hints and feedback.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>Session Config:</strong> Choose interview stage (Phone Screen through Superday) and target company</p>
              <p>✅ <strong>Live Coach Launch:</strong> One-click launch into full-screen real-time coaching</p>
              <p>✅ <strong>Session History:</strong> View past Live Coach and recorded sessions with full transcripts</p>
              <p>✅ <strong>Pre-Fill from Tracker:</strong> When launched from an application, company and stage are pre-filled</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/ai-assistant" className="underline">/app/ai-assistant</Link></p>
            </div>
          </section>

          {/* Help Assistant */}
          <section id="help-assistant">
            <h2 className="text-2xl font-bold mb-4">💡 Help Assistant</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">A chat widget available on every page via the bottom-right button. Ask questions about using the website — accounts, features, plans, navigation, and troubleshooting. Powered by AI for semantic understanding with a knowledge base of site FAQs.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>AI-Powered:</strong> AI API for natural-language question understanding — not just keyword matching</p>
              <p>✅ <strong>Quick Questions:</strong> Suggested question chips when the chat opens</p>
              <p>✅ <strong>Email Escalation:</strong> Send to support team when the assistant cannot resolve your question</p>
              <p>✅ <strong>Available Everywhere:</strong> Bottom-right chat bubble on every page of the app</p>
            </div>
          </section>

          {/* Pricing */}
          <section id="pricing">
            <h2 className="text-2xl font-bold mb-4">⭐ Plans & Pricing</h2>
            <div className="overflow-x-auto"><table className="w-full text-sm border border-border rounded-xl"><thead><tr className="bg-muted/30"><th className="text-left p-3 font-semibold">Feature</th><th className="text-center p-3">Free</th><th className="text-center p-3 bg-primary/[0.02]">Pro (<ProPriceLabel />)</th><th className="text-center p-3">Premium (<PremiumPriceLabel />)</th></tr></thead><tbody className="text-muted-foreground">
              {[["AI Assistant (voice minutes)","—",`${formatVoiceMinutes("pro")} min/month`,`${formatVoiceMinutes("premium")} min/month`],["Question Bank","✅ 1,000+","✅ 1,000+","✅ 1,000+"],["Finance Quiz","✅","✅","✅"],["Live Coach","—","Real-time AI hints","Real-time AI hints"],["Application Tracker","✅","✅","✅"],["Community Forum","✅","✅","✅"],["Favorite Questions","—","✅","✅"],["Interview Reminders","—","✅ Email","✅ Email"],["Job Board Alerts","—","✅ Email","✅ Email"],["Email Support","Community","Priority","Priority"],["Trial","—","1-day trial","1-day trial"]].map(([f,free,pro,prem])=><tr key={f} className="border-t border-border"><td className="p-3 font-medium text-foreground">{f}</td><td className="p-3 text-center">{free}</td><td className="p-3 text-center bg-primary/[0.02]">{pro}</td><td className="p-3 text-center">{prem}</td></tr>)}
            </tbody></table></div>
            <p className="mt-4 text-sm text-muted-foreground">View full details at <Link href="/pricing" className="text-primary hover:underline">/pricing</Link> and manage your plan at <Link href="/app/subscription" className="text-primary hover:underline">/app/subscription</Link>.</p>
          </section>
        </div>
      </div>
    </main>
    <Footer />
  </>;
}

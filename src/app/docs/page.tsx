import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { navItems } from "@/lib/mockData";
import { ChevronRightIcon, SearchIcon } from "@/components/icons";

const sections = [
  { id:"overview", title:"Platform Overview", icon:"🏦" },
  { id:"getting-started", title:"Getting Started", icon:"🚀" },
  { id:"mock-interviews", title:"Mock Interviews", icon:"🎤" },
  { id:"quizzes", title:"Finance Quizzes", icon:"📝" },
  { id:"self-assessment", title:"Finance Quiz Tool", icon:"🎯" },
  { id:"notes", title:"Interview Notes", icon:"📄" },
  { id:"resume", title:"Resume Builder", icon:"💼" },
  { id:"ai-assistant", title:"AI Interview Assistant", icon:"🤖" },
  { id:"chatbot", title:"Finance Coach Chatbot", icon:"💬" },
  { id:"invites", title:"Invites & Referrals", icon:"👥" },
  { id:"pricing", title:"Plans & Pricing", icon:"⭐" },
];

export default function DocsPage() {
  return <>
    <Header navItems={navItems} />
    <main className="pt-24 pb-16">
      <div className="container-page max-w-4xl">
        <h1 className="text-3xl font-bold text-foreground mb-2">Documentation</h1>
        <p className="text-muted-foreground mb-10">Everything you need to know about InterviewBanker. Complete guide to all features and capabilities.</p>

        {/* Quick nav */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-12">
          {sections.map(s => <a key={s.id} href={`#${s.id}`} className="flex items-center gap-2 p-3 border border-border rounded-xl hover:border-primary/30 hover:bg-accent transition-all text-sm"><span>{s.icon}</span><span className="font-medium">{s.title}</span></a>)}
        </div>

        <div className="space-y-16">
          {/* Overview */}
          <section id="overview">
            <h2 className="text-2xl font-bold mb-4">🏦 Platform Overview</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">InterviewBanker is an AI-powered finance interview preparation platform purpose-built for investment banking, private equity, and finance career candidates. The platform combines mock interviews with AI feedback, six specialized finance quizzes, a self-assessment tool with 25 questions across 9 technical categories, interview notes with export capabilities, a resume builder with 12 templates, an AI-powered interview assistant, a finance knowledge chatbot with 78+ FAQs, and comprehensive progress tracking — all accessible through a web-based dashboard with no downloads required.</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm text-muted-foreground">
              {["40+ pages","11 API routes","254+ questions","78 FAQs","6 quizzes","12 resume templates","20 company presets","30+ blog articles"].map(f => <div key={f} className="bg-muted/30 rounded-lg px-3 py-2 text-center text-xs font-medium">{f}</div>)}
            </div>
          </section>

          {/* Getting Started */}
          <section id="getting-started">
            <h2 className="text-2xl font-bold mb-4">🚀 Getting Started</h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p><strong>1. Create an Account:</strong> Visit the <Link href="/auth/login" className="text-primary hover:underline">Sign In page</Link> and enter your email. No credit card is required for the Free plan. You can also continue as a guest to explore the dashboard immediately.</p>
              <p><strong>2. Set Your Preferences:</strong> Navigate to <Link href="/app/settings/profile" className="text-primary hover:underline">Profile Settings</Link> to set your target industry (Investment Banking, Private Equity, Asset Management, etc.), target level (Analyst, Associate, VP), and preferred language.</p>
              <p><strong>3. Explore the Dashboard:</strong> Your <Link href="/app" className="text-primary hover:underline">Dashboard</Link> shows your interview count, practice sessions, exam completions, and recent activity. Use the sidebar to navigate between features.</p>
              <p><strong>4. Start Practicing:</strong> Begin with our <Link href="/app/quizzes" className="text-primary hover:underline">Finance Quizzes</Link> to assess your knowledge, then move to <Link href="/app/mock-interview" className="text-primary hover:underline">Mock Interviews</Link> for AI-powered practice sessions.</p>
            </div>
          </section>

          {/* Mock Interviews */}
          <section id="mock-interviews">
            <h2 className="text-2xl font-bold mb-4">🎤 Mock Interviews</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Practice with AI-powered mock interviews tailored to finance roles. Configure your session with company presets (Goldman Sachs, JPMorgan, Morgan Stanley, Evercore, Lazard, and more), select difficulty level, and record your responses.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>Company Presets:</strong> 6 preset role/company combinations covering top investment banks</p>
              <p>✅ <strong>Interview Recorder:</strong> Browser-based audio recording with timer and simulated transcription</p>
              <p>✅ <strong>AI Feedback:</strong> Claude-powered analysis of your responses with scoring (0-100) and specific improvement suggestions (via /api/interviews/feedback)</p>
              <p>✅ <strong>Interview History:</strong> Track all completed, upcoming, passed, and failed interviews with scores</p>
              <p>✅ <strong>Interview Notes Integration:</strong> Create linked notes for each interview session</p>
            </div>
          </section>

          {/* Quizzes */}
          <section id="quizzes">
            <h2 className="text-2xl font-bold mb-4">📝 Finance Quizzes</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Six specialized quizzes with 88 questions covering core finance topics. Questions are shuffled on each attempt, answers are graded instantly with explanations, and you can retake quizzes to track improvement.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ <strong>LBO Basics</strong> — 10 questions on leveraged buyout mechanics, returns, debt structures</p>
              <p>✅ <strong>Valuation Methods</strong> — 15 questions on DCF, comps, precedent transactions</p>
              <p>✅ <strong>Investment Banking Fundamentals</strong> — 15 questions on M&A, IPOs, bank structure</p>
              <p>✅ <strong>Accounting Crash Course</strong> — 15 questions on financial statements, ratios, working capital</p>
              <p>✅ <strong>Market Knowledge</strong> — 15 questions on interest rates, yield curves, economic indicators</p>
              <p>✅ <strong>M&A Deal Mechanics</strong> — 15 questions on deal structures, purchase types, accretion/dilution</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/quizzes" className="underline">/app/quizzes</Link></p>
            </div>
          </section>

          {/* Finance Quiz */}
          <section id="self-assessment">
            <h2 className="text-2xl font-bold mb-4">🎯 Finance Quiz Tool</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Built-in testing tool with 25 questions across 9 categories. Configure your test by category, difficulty, question count, and time limit. Results are saved to your browser with a complete history table.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ 25 questions across Algorithms, Data Structures, C/C++, OS, Networking, Databases, System Design, Software Engineering, Frontend</p>
              <p>✅ Configurable: 5-30 questions, 10-60 minute time limits, All/Easy/Medium/Hard difficulty</p>
              <p>✅ Timed testing with auto-submit, instant feedback with explanations after each answer</p>
              <p>✅ Score history stored locally with stats (average, best, total tests)</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/self-test" className="underline">/app/self-test</Link></p>
            </div>
          </section>

          {/* Notes */}
          <section id="notes">
            <h2 className="text-2xl font-bold mb-4">📄 Interview Notes</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Create, organize, and search interview preparation notes. Link notes to specific companies, categories, and difficulty levels. The rich note editor includes tagging, company filtering, and a search function.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ Create notes with title, company, category, difficulty, tags, and content</p>
              <p>✅ Search by title, company, or tags</p>
              <p>✅ Company presets: Goldman Sachs, JPMorgan, Morgan Stanley, Evercore, Barclays, and more</p>
              <p>✅ Categories: Technical, Behavioral, Industry, Case Study</p>
              <p>✅ 6 pre-loaded sample notes for reference</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/notes" className="underline">/app/notes</Link></p>
            </div>
          </section>

          {/* Resume Builder */}
          <section id="resume">
            <h2 className="text-2xl font-bold mb-4">💼 Resume Builder</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Build and edit your resume with 12 template options. Includes AI-powered features for JD customization, scoring, and enhancement.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ 12 templates (4 free, 8 premium) with layout previews</p>
              <p>✅ Theme colors, font size, paper size (A4/US Letter) customization</p>
              <p>✅ Content editor with professional summary, work experience, education, and projects</p>
              <p>✅ AI features: JD customization, AI scoring, and enhancement (Pro/Premium)</p>
              <p>✅ Sample resume included for reference (Alex Zhang — Investment Banking Associate)</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/resumes" className="underline">/resumes</Link></p>
            </div>
          </section>

          {/* AI Assistant */}
          <section id="ai-assistant">
            <h2 className="text-2xl font-bold mb-4">🤖 AI Interview Assistant</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Configure and launch your AI-powered interview assistant with audio input controls, response mode settings, and quick actions.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ Audio input toggles: Microphone and System Audio capture</p>
              <p>✅ Response mode: Auto Answer or Manual Trigger</p>
              <p>✅ Voice recognition toggle for real-time transcription</p>
              <p>✅ Response style: Quick / Think / Expand</p>
              <p>✅ Quick actions: Settings, Knowledge Base, Keyboard Shortcuts</p>
              <p>✅ Client download section with stealth mode option</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/ai-assistant" className="underline">/app/ai-assistant</Link></p>
            </div>
          </section>

          {/* Chatbot */}
          <section id="chatbot">
            <h2 className="text-2xl font-bold mb-4">💬 Finance Coach Chatbot</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">A floating chat widget available on every page. Searches our knowledge base of 78 FAQs across 12 categories including Account Help, Features, Technical Support, Valuation, LBO, M&A, Accounting, Markets, Private Equity, and Investment Banking.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ Accessible from any page via the bottom-right chat bubble</p>
              <p>✅ Keyword-based FAQ matching with scoring algorithm</p>
              <p>✅ Category-linked responses point to relevant quizzes for practice</p>
              <p>✅ Available via API: GET /api/faq/search?q=your+question</p>
            </div>
          </section>

          {/* Invites */}
          <section id="invites">
            <h2 className="text-2xl font-bold mb-4">👥 Invites & Referrals</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">Invite friends to InterviewBanker and earn rewards. Track your invite statistics, share your invite code via email or messaging, and monitor invite history with status tracking.</p>
            <div className="bg-muted/30 rounded-xl p-4 text-sm space-y-2 text-muted-foreground">
              <p>✅ Unique invite code with one-click copy</p>
              <p>✅ Share options: WhatsApp, X/Twitter, Email, Copy Link</p>
              <p>✅ Stats dashboard: Total Invites, Accepted, Pending, Days Earned</p>
              <p>✅ Invite history table with status badges (Accepted, Pending, Expired)</p>
              <p>✅ Rewards: 30 days of Pro membership per successful invite</p>
              <p className="mt-2 text-primary font-medium">Access at: <Link href="/app/invites" className="underline">/app/invites</Link></p>
            </div>
          </section>

          {/* Pricing */}
          <section id="pricing">
            <h2 className="text-2xl font-bold mb-4">⭐ Plans & Pricing</h2>
            <div className="overflow-x-auto"><table className="w-full text-sm border border-border rounded-xl"><thead><tr className="bg-muted/30"><th className="text-left p-3 font-semibold">Feature</th><th className="text-center p-3">Free</th><th className="text-center p-3 bg-primary/[0.02]">Pro (€29.99/mo)</th><th className="text-center p-3">Premium (€79.99/mo)</th></tr></thead><tbody className="text-muted-foreground">
              {[["Mock Interviews","5/month","Unlimited","Unlimited"],["Finance Quizzes","All 6","All 6","All 6"],["Finance Quiz","25 questions","25 questions","25 questions"],["Interview Notes","10","Unlimited","Unlimited"],["AI Assistant","Basic","Advanced","Premium"],["Finance Chatbot","78 FAQs","78 FAQs","78 FAQs"],["Analytics","Basic","Advanced","Advanced"],["Support","24hr response","2hr priority","Guaranteed 24hr"],["Ad-Free","No","Yes","Yes"]].map(([f,free,pro,prem])=><tr key={f} className="border-t border-border"><td className="p-3 font-medium text-foreground">{f}</td><td className="p-3 text-center">{free}</td><td className="p-3 text-center bg-primary/[0.02]">{pro}</td><td className="p-3 text-center">{prem}</td></tr>)}
            </tbody></table></div>
            <p className="mt-4 text-sm text-muted-foreground">View full details at <Link href="/pricing" className="text-primary hover:underline">/pricing</Link> and manage your plan at <Link href="/app/subscription" className="text-primary hover:underline">/app/subscription</Link>.</p>
          </section>
        </div>
      </div>
    </main>
    <Footer />
  </>;
}

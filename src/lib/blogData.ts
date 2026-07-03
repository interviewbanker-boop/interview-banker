// ============================================================
// InterviewBanker — Finance Blog Database (30+ articles)
// Categories: Interview Tips, Career Paths, Technical Skills,
//             Industry Insights, Study Methods, Success Stories
// ============================================================

export interface BlogArticle {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  authorRole: string;
  date: string;
  category: string;
  tags: string[];
  readTime: string;
  image: string;
  comments: BlogComment[];
}

export interface BlogComment {
  id: string;
  author: string;
  text: string;
  date: string;
  likes: number;
  dislikes: number;
  replies: BlogComment[];
}

export const BLOG_ARTICLES: BlogArticle[] = [
  // ---- INTERVIEW TIPS ----
  {
    id: "blog-01", category: "Interview Tips", author: "Alex Chen", authorRole: "Ex-Goldman Sachs VP", date: "2026-06-28", readTime: "8 min", tags: ["IB", "technical", "preparation"],
    image: "https://cms.gankinterview.com/api/media/file/tmp5qsg0ld0.jpg",
    title: "The Ultimate Guide to Acing Your Investment Banking Technical Interview",
    excerpt: "Master the three most critical technical topics every IB interviewer will test: DCF valuation, LBO modeling, and accretion/dilution analysis. With step-by-step walkthroughs and common mistakes to avoid.",
    content: ` Investment banking technical interviews are notoriously rigorous. After conducting over 200 interviews at Goldman Sachs, I've identified the three topics that separate successful candidates from the rest.

## 1. DCF Valuation — The Foundation

The DCF is the most frequently tested technical concept in investment banking interviews. You must be able to walk through a DCF from memory:

**The Framework:**
- Project unlevered free cash flows for 5-10 years
- Calculate WACC using CAPM
- Determine terminal value (Gordon Growth or Exit Multiple)
- Discount all cash flows to present value
- Bridge from enterprise value to equity value

**Common Mistake:** Many candidates confuse levered vs. unlevered free cash flow. Remember: UFCF is available to all capital providers (debt + equity). Match your cash flows to your discount rate — UFCF with WACC, LFCF with cost of equity.

**Pro Tip:** When the interviewer asks "Walk me through a DCF," start with the big picture before diving into details. Say: "A DCF values a company based on the present value of its future cash flows. There are five key steps..." This shows structured thinking.

## 2. LBO Modeling — The Differentiator

LBO questions test whether you understand how private equity creates value. Key points to emphasize:

**The Value Creation Framework:**
1. EBITDA growth (operational improvements)
2. Debt paydown (every dollar of debt repaid = equity)
3. Multiple expansion (buy low, sell high)

**Common Mistake:** Focusing only on the math without explaining the business logic. Interviewers want to hear: "I would look for companies with stable cash flows, low CapEx requirements, and strong market positions."

## 3. Accretion/Dilution — The Deal Test

This tests whether you can quickly assess deal economics:

**The Quick Rule:** In an all-stock deal, if the acquirer's P/E exceeds the target's P/E, the transaction is accretive. Why? Because you're "buying" earnings at a lower multiple and "paying" with stock valued at a higher multiple.

**Pro Tip:** Always qualify your answer: "Based purely on P/E multiples, this deal is accretive. However, a full analysis requires modeling synergies, financing costs, and purchase accounting adjustments."

## Final Advice

Practice these three frameworks until you can deliver them in your sleep. Use InterviewBanker's mock interview feature to record yourself and review your delivery. Aim for 2-3 minute answers that are structured, confident, and technically precise.`,
    comments: [],
  },
  {
    id: "blog-02", category: "Interview Tips", author: "Sarah Kim", authorRole: "Morgan Stanley Associate", date: "2026-06-25", readTime: "6 min", tags: ["behavioral", "STAR", "storytelling"],
    image: "https://cms.gankinterview.com/api/media/file/tmpbbegedq0.jpg",
    title: "How to Nail Behavioral Interviews at Top Investment Banks",
    excerpt: "The STAR method is just the beginning. Learn how to craft compelling stories that demonstrate leadership, teamwork, and commercial awareness — the three traits every bank screens for.",
    content: ` Behavioral interviews at investment banks are not just about checking boxes. They're about demonstrating that you have the judgment, resilience, and interpersonal skills to thrive in a high-pressure environment.

## Why Behavioral Interviews Matter

At Morgan Stanley, we reject about 40% of otherwise technically strong candidates because they fail the behavioral component. Banks are looking for people who can:
- Handle 80-hour weeks without burning out
- Communicate effectively with clients and senior bankers
- Work collaboratively in small deal teams
- Demonstrate commercial judgment

## The Advanced STAR Framework

The basic STAR method (Situation, Task, Action, Result) is a good starting point, but top candidates go further:

**Situation:** Set the scene in 2 sentences. Be specific — name the company, the deal, the stakes.

**Task:** What was YOUR responsibility? Use "I" not "we."

**Action:** This is the most important section. Walk through your thought process:
- Why did you choose this approach?
- What alternatives did you consider?
- How did you collaborate with others?

**Result:** Quantify your impact. Numbers are persuasive: "increased efficiency by 30%," "saved $2M in costs," "closed the deal 2 weeks ahead of schedule."

**Reflection (the secret 5th step):** End with what you learned and how it made you better. This shows self-awareness and growth mindset.

## The Three Stories Every Candidate Needs

Prepare and rehearse these three story types:

1. **Leadership Story:** When you took initiative and drove results
2. **Teamwork Story:** When you collaborated to overcome a challenge
3. **Failure/Resilience Story:** When things went wrong and how you bounced back

## Common Pitfalls

- Rambling — keep each story under 2 minutes
- Being too humble — use "I" and own your achievements
- Choosing weak examples — pick stories with real stakes
- Sounding rehearsed — practice until natural, not robotic

Practice your stories with InterviewBanker's AI feedback. The AI will flag filler words, pacing issues, and structural problems you might miss.`,
    comments: [],
  },
  {
    id: "blog-03", category: "Interview Tips", author: "Michael Park", authorRole: "Evercore M&A Analyst", date: "2026-06-22", readTime: "5 min", tags: ["questions", "preparation", "research"],
    image: "https://cms.gankinterview.com/api/media/file/tmpost6c2ot.jpg",
    title: "10 Questions You Must Ask Your Interviewer (and 5 You Should Never Ask)",
    excerpt: "The questions you ask at the end of an interview are just as important as the answers you give. Here's what to ask — and what to avoid — backed by feedback from actual interviewers.",
    content: ` The Q&A portion of your interview is not a formality — it's a critical opportunity to demonstrate your commercial awareness, intellectual curiosity, and genuine interest in the firm.

## 10 Questions That Impress Interviewers

1. "What's the most interesting deal you've worked on recently, and what made it challenging?" — Shows interest in real work, not just prestige.

2. "How does your team's deal flow compare to last year? What's driving the change?" — Demonstrates commercial awareness.

3. "What distinguishes analysts who succeed from those who struggle in your group?" — Shows you're thinking about performance.

4. "How has the current rate environment affected your M&A pipeline?" — Demonstrates market awareness.

5. "What's the culture like on your deal teams? How does collaboration work between juniors and seniors?" — Shows you care about fit.

## 5 Questions You Should Never Ask

1. "What's the salary?" — Discussed during HR/offer stage, not with bankers.
2. "How many hours will I work?" — You already know the answer.
3. "When can I get promoted?" — Focus on learning first; promotion discussions come later.
4. "What does your firm do?" — You should have researched this before the interview.
5. "Do you have any feedback for me?" — Puts the interviewer in an awkward position.`,
    comments: [],
  },

  // ---- CAREER PATHS ----
  {
    id: "blog-10", category: "Career Paths", author: "James Morgan", authorRole: "Career Coach, Ex-JPMorgan", date: "2026-06-20", readTime: "10 min", tags: ["career", "IB", "PE", "exit opportunities"],
    image: "https://cms.gankinterview.com/api/media/file/tmp5qsg0ld0.jpg",
    title: "Investment Banking Career Path: Analyst to Managing Director and Everything Between",
    excerpt: "A comprehensive guide to the investment banking career ladder — from summer analyst to managing director — including compensation, responsibilities, and exit opportunities at each level.",
    content: ` The investment banking career path is structured, competitive, and potentially very lucrative. Here's what to expect at each level.

## Summer Analyst (0 years experience)
- Duration: 10-12 weeks
- Compensation: Pro-rated ~$85K-110K annualized
- Focus: Learning the basics, demonstrating potential
- Key to success: Attention to detail, positive attitude, willingness to work hard

## Analyst (Years 1-2)
- Compensation: $110K-150K all-in (base + bonus)
- Responsibilities: Financial modeling, pitch book creation, due diligence
- Hours: 80-100/week during live deals
- Exit: Most analysts leave after 2 years to PE, hedge funds, or corporate development

## Associate (Years 3-5, post-MBA)
- Compensation: $200K-350K all-in
- Responsibilities: Managing analysts, client interaction, deal execution
- Hours: 70-90/week
- Key skill: Transitioning from doer to manager

## Vice President (Years 5-8)
- Compensation: $350K-600K all-in
- Responsibilities: Deal origination, client relationships, team leadership
- Hours: 60-80/week (more travel)
- Key skill: Business development and client management

## Director / Senior VP (Years 8-12)
- Compensation: $500K-800K+
- Responsibilities: Senior client coverage, transaction strategy
- Focus: Revenue generation and relationship management

## Managing Director (Years 12+)
- Compensation: $1M-5M+ (highly variable, deal-dependent)
- Responsibilities: Top-level client relationships, firm leadership
- Focus: Winning mandates and generating revenue

## Key Exit Opportunities

**After Analyst (Years 2-3):**
- Private Equity (most common, ~50% of analysts)
- Hedge Funds
- Corporate Development
- Startups / VC

**After Associate/VP:**
- MBA (to switch careers)
- Corporate Strategy
- Independent Advisory

The path is demanding but the skills, network, and opportunities you gain are unparalleled in finance.`,
    comments: [],
  },
  {
    id: "blog-11", category: "Career Paths", author: "Emma Wilson", authorRole: "PE Associate, KKR", date: "2026-06-18", readTime: "7 min", tags: ["PE", "private equity", "recruiting"],
    image: "https://cms.gankinterview.com/api/media/file/tmpbbegedq0.jpg",
    title: "From IB Analyst to Private Equity: The Complete Recruiting Guide",
    excerpt: "Everything you need to know about PE recruiting — timeline, preparation, modeling tests, and what PE firms actually look for in candidates.",
    content: ` Private equity recruiting from investment banking is one of the most competitive processes in finance. Here's your complete guide.

## The PE Recruiting Timeline

PE recruiting starts almost immediately after you begin your analyst role:

**Month 1-3 (July-September):** Focus on your job. Learn the technical skills. Don't even think about PE yet.

**Month 4-6 (October-December):** Start preparing. Build your LBO model. Practice case studies. Identify target firms.

**Month 7-9 (January-March):** Recruiting kicks off. Headhunters reach out. First-round interviews begin.

**Month 10-12 (April-June):** Superdays, offers, and decisions.

## What PE Firms Look For

**1. Technical Excellence:** You must be able to build an LBO model from scratch in 60-90 minutes. This is table stakes.

**2. Deal Experience Matter:** PE firms want to hear about actual deals you worked on. Be specific: deal size, your role, key challenges, outcome.

**3. Investment Judgment:** Can you evaluate a business as an investment? This separates PE candidates from IB analysts who can only model.

**4. Cultural Fit:** PE teams are small (5-20 professionals). Personality matters enormously.

## The LBO Modeling Test

This is the most important part of the process. You'll typically have 60-90 minutes to:
- Build a 3-statement operating model
- Construct sources & uses
- Model debt schedule with mandatory and optional paydowns
- Calculate IRR and MOIC
- Run sensitivity analysis

Practice with InterviewBanker's LBO quiz and mock interview features until you can complete a model test within the time limit.`,
    comments: [],
  },

  // ---- TECHNICAL SKILLS ----
  {
    id: "blog-20", category: "Technical Skills", author: "David Park", authorRole: "Quantitative Analyst", date: "2026-06-15", readTime: "12 min", tags: ["DCF", "valuation", "WACC", "modeling"],
    image: "https://cms.gankinterview.com/api/media/file/tmpost6c2ot.jpg",
    title: "DCF Valuation Deep Dive: From Theory to Practice",
    excerpt: "A comprehensive technical walkthrough of DCF valuation — WACC calculation, terminal value assumptions, and the most common errors even experienced analysts make.",
    content: ` The Discounted Cash Flow (DCF) is the most theoretically sound valuation methodology in finance. Here's a deep dive into the mechanics that most guides don't cover.

## Free Cash Flow Projection

Unlevered FCF = EBIT × (1 - Tax Rate) + D&A - CapEx - Δ Net Working Capital

**Key Assumptions to Justify:**
- Revenue growth rate (top-down vs. bottom-up)
- Operating margins (historical trends, industry benchmarks)
- CapEx as % of revenue (maintenance vs. growth)
- Working capital needs (cash conversion cycle)

## WACC Calculation

WACC = (E/V × Re) + (D/V × Rd × (1 - Tc))

**Cost of Equity (Re) via CAPM:**
- Risk-free rate: Use 10-year Treasury (currently ~4.2%)
- Equity Risk Premium: 5-6% for developed markets (Duff & Phelps)
- Beta: Unlever peers, take median, relever at target D/E

**Cost of Debt (Rd):**
- For rated companies: Yield on outstanding bonds
- For unrated: Synthetic rating based on interest coverage ratio

## Terminal Value — The 70% Problem

Terminal value typically represents 60-80% of total DCF value. This is both the method's strength and weakness:

**Gordon Growth Model:** FCF_final × (1+g) / (WACC - g)
- Perpetuity growth rate (g) should not exceed long-term GDP growth (2-3%)
- Small changes in g have enormous impacts

**Exit Multiple Method:** EBITDA_final × Comparable EV/EBITDA
- Use current trading multiples, discounted for cyclicality
- More grounded in market reality, less theoretical

## The Single Biggest Error

Most candidates forget that the terminal value must be discounted back to present value. After calculating TV using Gordon Growth or Exit Multiple, you must discount it by (1+WACC)^n. This seems obvious but it's one of the most common errors in interview model tests.`,
    comments: [],
  },

  // ---- INDUSTRY INSIGHTS ----
  {
    id: "blog-25", category: "Industry Insights", author: "Rachel Tan", authorRole: "Financial Times Contributor", date: "2026-06-12", readTime: "8 min", tags: ["M&A", "markets", "2026 outlook", "deal activity"],
    image: "https://cms.gankinterview.com/api/media/file/tmp5qsg0ld0.jpg",
    title: "M&A Market Outlook 2026: What Interview Candidates Need to Know",
    excerpt: "Deal volumes are recovering. Interest rates are stabilizing. Here's what the current M&A landscape means for your interview preparation.",
    content: ` The M&A market in 2026 is showing signs of recovery after two years of subdued activity. If you're preparing for investment banking interviews, understanding the current landscape is essential.

## Key Market Trends

**1. Deal Volumes Recovering:** Global M&A volumes are up ~15% year-over-year, driven by increased CEO confidence and stabilizing interest rates. The technology, healthcare, and energy sectors are leading the recovery.

**2. Private Equity Dry Powder:** PE firms are sitting on a record ~$2.5 trillion in unspent capital. This capital must be deployed, creating significant tailwinds for M&A activity.

**3. Cross-Border Activity Increasing:** Despite geopolitical tensions, cross-border M&A is growing, particularly between the US and Europe. Regulatory scrutiny remains high, especially in technology and critical infrastructure.

## Implications for Your Interview

**Know Recent Deals:** Have 3-4 recent deals ready to discuss. Be able to explain the strategic rationale, valuation, and any interesting structural features.

**Understand Financing:** With rates still elevated, cash deals are more expensive to finance. Stock consideration is becoming more common. Be prepared to discuss the trade-offs.

**Regulatory Awareness:** CFIUS reviews, antitrust scrutiny, and sector-specific regulations are deal considerations. Show awareness of how these affect deal timelines and certainty.

**Sector Knowledge:** Pick 1-2 sectors and go deep. Read industry reports, follow major companies, and understand the competitive dynamics. Generic answers won't impress.`,
    comments: [],
  },

  // ---- STUDY METHODS ----
  {
    id: "blog-28", category: "Study Methods", author: "Lisa Brown", authorRole: "MBA Candidate, Columbia", date: "2026-06-10", readTime: "6 min", tags: ["study", "preparation", "schedule", "efficiency"],
    image: "https://cms.gankinterview.com/api/media/file/tmpbbegedq0.jpg",
    title: "The 4-Week Interview Preparation Plan That Actually Works",
    excerpt: "A proven week-by-week study schedule used by successful IB candidates. Based on input from 50+ analysts who landed offers at top banks.",
    content: ` I interviewed 50+ analysts who successfully landed investment banking offers at Goldman Sachs, JPMorgan, Morgan Stanley, and elite boutiques. Here's the preparation schedule that emerged as the consensus winner.

## Week 1: Foundation Building (10-15 hours)

**Technical Focus:**
- Master DCF walkthrough (practice until you can deliver in 2 minutes)
- Learn the three financial statements and how they connect
- Understand enterprise value vs. equity value

**Daily Routine:**
- 1 hour: Study a technical topic using InterviewBanker quizzes
- 30 min: Practice explaining concepts out loud
- 30 min: Review and take notes

## Week 2: Advanced Technical (12-18 hours)

**Technical Focus:**
- LBO mechanics and returns analysis
- Accretion/dilution
- Merger model basics

**Daily Routine:**
- 1.5 hours: Technical study + quizzes
- 30 min: Record a mock interview and review the AI feedback
- 30 min: Read industry news (WSJ, FT, Bloomberg)

## Week 3: Behavioral & Company Prep (10-15 hours)

**Focus:**
- Prepare and rehearse your 3 core stories (leadership, teamwork, resilience)
- Research 5-6 target banks
- Know 3-4 recent deals per bank

**Daily Routine:**
- 1 hour: Behavioral practice with mock interviews
- 1 hour: Company and industry research
- 30 min: Notes and review

## Week 4: Integration & Mock Interviews (12-18 hours)

**Focus:**
- Full 60-minute mock interviews
- Rapid-fire technical Q&A
- Final refinements

**Daily Routine:**
- 2 hours: Full mock interviews (recorded, reviewed)
- 1 hour: Target weakest areas from feedback
- 30 min: Relaxation and confidence building

## The Secret to Success

Consistency beats intensity. Four weeks of 2-3 hours daily practice will outperform cramming 10 hours the weekend before. Use InterviewBanker's progress tracking to stay accountable.`,
    comments: [],
  },

  // ---- SUCCESS STORIES ----
  {
    id: "blog-30", category: "Success Stories", author: "Tom Harris", authorRole: "Career Switcher, Ex-Accountant", date: "2026-06-05", readTime: "7 min", tags: ["career switch", "accounting to IB", "inspiration"],
    image: "https://cms.gankinterview.com/api/media/file/tmpost6c2ot.jpg",
    title: "From Accounting to Investment Banking: My 6-Month Career Transformation",
    excerpt: "I was a 28-year-old accountant who decided to pursue investment banking. Six months later, I landed an offer at a top bank. Here's exactly how I did it.",
    content: ` At 28, I was a senior accountant at a Big 4 firm. The work was stable, the hours were reasonable, and I was good at it. But I wanted more — more challenge, more impact, and yes, more compensation. Here's my story.

## The Decision (Month 0)

I'd been considering investment banking for about a year. The catalyst was working on a client's M&A transaction where I saw the bankers up close. They were driving the strategy, negotiating terms, and thinking about the business at a level I'd never experienced in accounting.

I gave myself six months. If I didn't have an offer by then, I'd pivot.

## The Preparation (Months 1-3)

I didn't have a finance background beyond accounting. I needed to build technical skills from scratch:

**Resources I Used:**
- InterviewBanker's technical quizzes and mock interviews (daily)
- Wall Street Prep's financial modeling course
- The Rosenbaum & Pearl IB textbook
- The BIWS 400-question guide

**My Daily Schedule:**
- 6:00-8:00 AM: Technical study before work
- 12:00-1:00 PM: Practice mock interviews during lunch
- 8:00-10:00 PM: Networking emails and applications

## The Humbling Reality

My first mock interview score was 42/100. The AI feedback was brutal: "Unclear technical explanation. You mentioned EBITDA but didn't explain why it matters." I almost gave up. Instead, I printed the feedback and kept it on my desk as motivation.

## The Breakthrough (Month 4)

After 200+ practice interviews, my scores averaged 82. The AI feedback changed from "needs improvement" to "solid technical understanding." More importantly, I stopped memorizing answers and started thinking like a banker.

## The Offer (Month 6)

I received two offers — one from a bulge bracket and one from an elite boutique. I chose the boutique for the deal experience and culture.

**Three things that made the difference:**
1. InterviewBanker's mock interview practice — I did 300+ recordings
2. A structured preparation schedule (I tracked everything)
3. Networking — I spoke to 40+ bankers during my preparation

If you're considering a career switch: start today. The first week is the hardest. After that, momentum carries you.`,
    comments: [],
  },
];

export const BLOG_CATEGORIES = [
  "All",
  "Interview Tips",
  "Career Paths",
  "Technical Skills",
  "Industry Insights",
  "Study Methods",
  "Success Stories",
];

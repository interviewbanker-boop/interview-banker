// ============================================================
// InterviewBanker — Unified Quiz Question Bank (1000+ MCQs)
// Merges all question sources + auto-generates additional MCQs.
// ============================================================

import { FINANCE_QUESTIONS } from "./financeQuestions";
import { QUESTION_BANK_1000 } from "./questionBank1000";

import type { Region } from "./questionBank1000";

export const ALL_REGIONS: Region[] = ["All", "North America", "Europe", "UK", "Asia", "Oceania"];
export const REGION_LABELS: Record<Region, string> = {
  All: "All Regions",
  "North America": "North America",
  Europe: "Europe",
  UK: "UK",
  Asia: "Asia",
  Oceania: "Oceania",
};

export interface QuizMCQ {
  id: string;
  text: string;
  category: string;
  difficulty: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  companies: string[];
  region: Region;
}

// ── Topic vocabulary for each category ─────────────────────
const CATEGORY_TOPICS: Record<string, string[]> = {
  Valuation: ["WACC", "DCF", "Terminal Value", "CAPM", "Beta", "Cost of Equity", "Cost of Debt", "Free Cash Flow", "Enterprise Value", "Equity Value", "EBITDA Multiple", "P/E Ratio", "EV/EBITDA", "Gordon Growth Model", "Perpetuity Method", "Exit Multiple", "Mid-Year Convention", "Unlevered Beta", "Risk-Free Rate", "Equity Risk Premium", "Size Premium", "Control Premium", "Minority Discount", "DLOC", "DLOM", "Sum of Parts"],
  LBO: ["IRR", "MOIC", "Debt Paydown", "EBITDA Growth", "Multiple Expansion", "Sources & Uses", "Debt Schedule", "Revolver", "Term Loan", "Senior Notes", "Subordinated Debt", "Mezzanine", "PIK Interest", "Excess Cash Sweep", "Covenants", "Dividend Recap", "Exit Strategy", "Paper LBO", "Credit Statistics", "Leverage Ratio"],
  "M&A": ["Accretion/Dilution", "EPS", "Exchange Ratio", "Purchase Price Allocation", "Goodwill", "Deferred Tax Liability", "Contingent Consideration", "Synergies", "Revenue Synergies", "Cost Synergies", "Form of Consideration", "Stock vs Cash Deal", "Breakup Fee", "No-Shop", "Go-Shop", "MAC Clause", "Hart-Scott-Rodino", "CFIUS", "Fairness Opinion", "Tender Offer"],
  Accounting: ["Income Statement", "Balance Sheet", "Cash Flow Statement", "Depreciation", "Amortization", "Revenue Recognition", "Matching Principle", "GAAP vs IFRS", "Working Capital", "Operating Lease", "Capital Lease", "Deferred Revenue", "Accrued Expenses", "Goodwill Impairment", "Inventory Methods", "LIFO vs FIFO", "Equity Method", "Consolidation", "Non-Controlling Interest", "Treasury Stock"],
  Markets: ["Interest Rates", "Yield Curve", "Federal Reserve", "ECB", "Inflation", "Bond Pricing", "Duration", "Convexity", "Credit Spreads", "LIBOR to SOFR", "Quantitative Easing", "Repo Market", "FX Markets", "Spot Rate", "Forward Rate", "Volatility", "VIX", "Options Pricing", "Black-Scholes", "Put-Call Parity"],
  Behavioral: ["STAR Method", "Strengths", "Weaknesses", "Why IB", "Why PE", "Why HF", "Teamwork", "Leadership", "Conflict Resolution", "Time Management", "Failure Story", "Success Story", "Deal Experience", "Client Interaction", "Long-Term Goals", "Why This Firm", "Cultural Fit", "Resume Walkthrough", "Walk Me Through a Deal", "Investment Pitch"],
  "Investment Banking": ["Sell-Side M&A", "Buy-Side M&A", "IPO Process", "Follow-On Offering", "Block Trade", "Private Placement", "Equity Research", "Sales & Trading", "Pitch Book", "CIM", "Management Presentation", "Buy-Side M&A", "Debt Issuance", "Leveraged Loan", "High-Yield Bond", "Convertible Bond", "At-The-Market Offering", "Rights Offering", "Spin-Off", "Carve-Out"],
  "Private Equity": ["Fund Structure", "Management Fee", "Carried Interest", "LP vs GP", "Capital Call", "Distribution Waterfall", "Hurdle Rate", "Preferred Return", "Buyout", "Growth Equity", "Venture Capital", "Co-Investment", "Secondaries", "Fund of Funds", "Evergreen Fund", "SPAC", "Club Deal", "Stapled Financing", "Vendor Due Diligence", "Exit Planning"],
  "Hedge Funds": ["Long/Short", "Market Neutral", "Global Macro", "Event Driven", "Relative Value", "Statistical Arbitrage", "High Frequency Trading", "Risk Arbitrage", "Distressed Debt", "Convertible Arbitrage", "Fixed Income Arbitrage", "Volatility Arbitrage", "CTA", "Managed Futures", "13F Filing", "2 and 20", "High Water Mark", "Lock-Up Period", "Prime Brokerage", "Short Selling"],
  "Career/Recruiting": ["Networking", "Information Interview", "Cold Email", "Resume", "Cover Letter", "Superday", "First Round", "Assessment Center", "Behavioral Interview", "Technical Interview", "Case Study", "Coffee Chat", "Follow-Up", "Thank You Note", "Headhunter", "Recruiter", "On-Cycle", "Off-Cycle", "Lateral Hiring", "MBA Recruiting"],
  "Private Credit": ["Direct Lending", "Unitranche", "Covenant-Lite", "First Lien", "Second Lien", "Mezzanine", "PIK Interest", "Dividend Recap", "Sponsor Coverage", "Credit Agreement", "Borrowing Base", "Delayed Draw", "Sourcing", "Originate-to-Hold", "EBITDA Add-Backs", "Fixed Charge Coverage", "Springing Covenant", "Equity Cure", "Accordion", "Hold Size"],
  "Fintech": ["Neobank", "Embedded Finance", "Interchange", "Payment Gateway", "BaaS", "Open Banking", "BNPL", "KYC/AML", "RegTech", "Real-Time Payments", "Tokenization", "PSD2/PSD3", "Acquiring Bank", "Super-App", "API-First", "ISO 20022", "Platform Economy", "Credit Underwriting", "Unit Economics", "ACH vs Wire"],
  "Blockchain": ["Smart Contract", "Proof of Stake", "Stablecoin", "DeFi", "Tokenomics", "AMM", "Layer 2", "Rollups", "NFT", "Oracle", "MEV", "DAO", "Composability", "CBDC", "Custody", "Staking", "Impermanent Loss", "Flash Loan", "Cross-Chain", "Liquidity Pool"],
  "Project Finance": ["DSCR", "CFADS", "Concession", "Offtake", "Waterfall", "Non-Recourse", "EPC Contract", "Mini-Perm", "LLCR", "Reserve Account", "Ring-Fencing", "PPA", "Tolling", "Construction Risk", "Political Risk", "Debt Sculpting", "Sponsor Guarantee", "Availability vs Volume", "Renewable Energy", "Advisory"],
  General: ["Financial Modeling", "Excel Skills", "PowerPoint", "Bloomberg Terminal", "Capital Markets", "Risk Management", "Corporate Finance", "Financial Analysis", "Due Diligence", "Valuation Methods", "Industry Research", "Company Analysis", "Market Analysis", "Economic Indicators", "Regulatory Framework", "Compliance", "ESG", "Sustainable Finance", "Corporate Governance", "Shareholder Activism"],
};

// ── Category-specific question templates ───────────────────
const QUESTION_TEMPLATES = [
  "What is {topic} and how is it used in {context}?",
  "How do you calculate {topic} in a {context} context?",
  "Compare {topic} to {topic2}. When would you use each?",
  "What factors affect {topic}?",
  "Why is {topic} important for {context}?",
  "Explain the relationship between {topic} and {topic2}.",
  "What is the formula for {topic}?",
  "How does {topic} impact {context} decisions?",
  "What are common mistakes when analyzing {topic}?",
  "Describe how {topic} changed over the last decade.",
];

// ── Distractor options pool ────────────────────────────────
const DISTRACTORS = [
  "It has no effect on the analysis",
  "The result is always doubled",
  "You ignore it in the calculation",
  "It only matters for public companies",
  "Private companies are exempt from this",
  "The impact is negligible (< 1%)",
  "The exact opposite approach is used",
  "You apply a 30% discount to account for it",
  "Standard industry practice ignores this",
  "Regulators have prohibited this method",
  "It's too theoretical for practical use",
  "Only relevant above $1B enterprise value",
  "This was deprecated after 2020",
  "The market already prices this in",
  "You should use the simple average instead",
  "Historical data is not available for this",
  "Only applies to companies with negative EBITDA",
  "The approach uses book value instead of market value",
  "It's identical to the equity method",
  "This only applies to cross-border transactions",
];

function pick<T>(arr: T[], n: number): T[] {
  const result: T[] = [];
  const used = new Set<number>();
  while (result.length < n && used.size < arr.length) {
    const i = Math.floor(Math.random() * arr.length);
    if (!used.has(i)) { used.add(i); result.push(arr[i]); }
  }
  return result;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── Generate MCQs from open-ended finance questions ─────────
function generateFromFinanceQuestions(): QuizMCQ[] {
  const mcqs: QuizMCQ[] = [];
  let idx = 0;

  for (const q of FINANCE_QUESTIONS) {
    const topics = q.expectedTopics || [];
    const answer = q.sampleAnswer || "";
    const sentences = answer.split(/[.!?]+/).filter(s => s.trim().length > 25);
    const category = q.category || "General";
    const catTopics = CATEGORY_TOPICS[category] || CATEGORY_TOPICS["General"];

    // Generate 3-5 MCQs per question
    const numVariants = 3 + Math.floor(idx % 3);

    for (let v = 0; v < numVariants; v++) {
      const topic = topics[v % topics.length] || catTopics[idx % catTopics.length];
      const topic2 = catTopics[(idx + v + 1) % catTopics.length];
      const dists = pick(DISTRACTORS, 3);
      const options = shuffle([`${sentences[0]?.slice(0, 60) || answer.slice(0, 60)}...`, ...dists]);

      const templates = [
        `Which concept is most relevant to understanding "${topic}" in the context of ${category}?`,
        `What is the key consideration for "${topic}" when evaluating ${category} scenarios?`,
        `How does "${topic2}" relate to "${topic}" in ${category} analysis?`,
        `What is the primary driver of "${topic}" in a ${category} context?`,
        `Which statement about "${topic}" is most accurate?`,
      ];

      mcqs.push({
        id: `genf-${++idx}`,
        text: templates[v % templates.length],
        category,
        difficulty: q.difficulty || "Medium",
        options,
        correctIndex: 0,
        explanation: sentences[0] || answer.slice(0, 200),
        companies: ["All Banks"],
        region: q.region || "All",
      });
    }
  }
  return mcqs;
}

// ── Region detection from topic keywords ──────────────────────
function detectRegionFromTopic(topic: string, category: string): Region {
  const t = topic.toLowerCase();
  // North America — US-specific frameworks and bodies
  if (/\b(gaap|sec|finra|irs|us treasury|federal reserve|cfius|hart.scott.rodino|dodd.frank|volcker|sarbanes.oxley|sox|section 382|delaware|nyse|nasdaq)\b/.test(t))
    return "North America";
  // UK-specific — UK GAAP, FCA, HMRC
  if (/\b(uk gaap|fca|hmrc|prudential regulation|companies house|lse|ftse)\b/.test(t))
    return "UK";
  // Europe — EU directives, ESMA, ECB, MiFID
  if (/\b(esma|ecb|ucits|mifid|psd2|psd3|gdpr|european|eu directive|basel.*eu)\b/.test(t))
    return "Europe";
  // Asia — MAS, HKMA, SEBI
  if (/\b(mas\b|hkma|sebi|shenzhen|shanghai|tse|sgx|japan.*fsa|singapore.*exchange)\b/.test(t))
    return "Asia";
  // Oceania — ASIC, APRA, ASX
  if (/\b(asic\b|apra|asx|australian|rbnz)\b/.test(t))
    return "Oceania";
  // IFRS is global but certain contexts imply region
  if (/\bifrs\b/.test(t) && (category === "Fintech" || category === "Markets"))
    return "Europe";
  return "All";
}

// ── Bulk-generate additional MCQs from category topics ─────
function generateBulkFromCategories(): QuizMCQ[] {
  const mcqs: QuizMCQ[] = [];
  let idx = 0;

  for (const [category, topics] of Object.entries(CATEGORY_TOPICS)) {
    if (category === "General") continue;

    for (let i = 0; i < topics.length; i++) {
      const topic = topics[i];
      const topic2 = topics[(i + 1) % topics.length];
      const context = category;
      const template = QUESTION_TEMPLATES[idx % QUESTION_TEMPLATES.length];

      const question = template
        .replace("{topic}", topic)
        .replace("{topic2}", topic2)
        .replace("{context}", context);

      const correctAnswer = `${topic} is a key concept in ${context} that drives valuation and decision-making.`;
      const dists = pick(DISTRACTORS, 3);
      const options = shuffle([correctAnswer, ...dists]);
      const correctIdx = options.indexOf(correctAnswer);

      const difficulties = ["Easy", "Medium", "Hard"];
      const difficulty = difficulties[i % 3];

      mcqs.push({
        id: `genb-${++idx}`,
        text: question,
        category,
        difficulty,
        options,
        correctIndex: correctIdx >= 0 ? correctIdx : 0,
        explanation: `${topic} is fundamental to ${context}. Understanding it is critical for accurate analysis.`,
        companies: ["All Banks"],
        region: detectRegionFromTopic(topic, category),
      });
    }
  }
  return mcqs;
}

// ── Generate MCQs from questionBank1000 ─────────────────────
function fromQuestionBank1000(): QuizMCQ[] {
  return QUESTION_BANK_1000.map(q => ({
    id: q.id,
    text: q.text,
    category: q.category,
    difficulty: q.difficulty,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
        companies: q.companies || ["All Banks"],
        region: q.region || "All",
  }));
}

// ── Build the unified bank ─────────────────────────────────
function buildBank(): QuizMCQ[] {
  const all: QuizMCQ[] = [
    ...fromQuestionBank1000(),
    ...generateFromFinanceQuestions(),
    ...generateBulkFromCategories(),
  ];

  // Deduplicate by normalized text prefix
  const seen = new Set<string>();
  const deduped: QuizMCQ[] = [];
  for (const q of all) {
    const key = q.text.slice(0, 70).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(q);
    }
  }

  return deduped;
}

export const QUIZ_BANK = buildBank();

export const QUIZ_CATEGORIES = ["All", ...new Set(QUIZ_BANK.map(q => q.category))].sort();
export const QUIZ_DIFFICULTIES = ["All", ...new Set(QUIZ_BANK.map(q => q.difficulty))].sort();
export const QUIZ_REGIONS: Region[] = ALL_REGIONS;

export function getFilteredQuestions(category: string, difficulty: string, region: Region = "All"): QuizMCQ[] {
  let qs = [...QUIZ_BANK];
  if (category !== "All") qs = qs.filter(q => q.category === category);
  if (difficulty !== "All") qs = qs.filter(q => q.difficulty === difficulty);
  if (region !== "All") qs = qs.filter(q => q.region === region);
  return qs;
}

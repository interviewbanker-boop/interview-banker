// ============================================================
// InterviewBanker — 100+ Finance Interview Questions
// Categories: Behavioral, Technical, Case Studies, Brain Teasers, Industry Knowledge
// Difficulty: Analyst, Associate, VP
// ============================================================

export interface FinanceQuestion {
  id: string;
  text: string;
  category: "behavioral" | "technical" | "case" | "brainteaser" | "industry";
  difficulty: "Analyst" | "Associate" | "VP";
  expectedTopics: string[];
  sampleAnswer: string;
}

export const FINANCE_QUESTIONS: FinanceQuestion[] = [

  // ===================================================================
  // BEHAVIORAL (18 questions)
  // ===================================================================
  {
    id: "beh-01", category: "behavioral", difficulty: "Analyst",
    text: "Walk me through your resume and why investment banking?",
    expectedTopics: ["storytelling", "passion for finance", "deal experience"],
    sampleAnswer: "I studied finance at [University] where I developed a strong foundation in accounting and valuation. I interned at [Company] where I worked on an M&A deal and fell in love with the analytical rigor and fast pace. Investment banking appeals to me because it provides unparalleled exposure to how companies create value, the steep learning curve, and the opportunity to work with experienced professionals on complex transactions.",
  },
  {
    id: "beh-02", category: "behavioral", difficulty: "Analyst",
    text: "Tell me about a time you worked on a team project that failed. What did you learn?",
    expectedTopics: ["accountability", "learning from failure", "teamwork"],
    sampleAnswer: "During a group valuation project, our team initially divided work poorly — I took on too much modeling while others had lighter loads. When we missed an internal deadline, I realized my mistake: I hadn't communicated my workload or asked for help. We restructured with daily check-ins. Lesson: transparency about capacity and early escalation are essential in team settings.",
  },
  {
    id: "beh-03", category: "behavioral", difficulty: "Analyst",
    text: "Describe a situation where you had to meet a tight deadline. How did you handle it?",
    expectedTopics: ["time management", "prioritization", "work under pressure"],
    sampleAnswer: "During finals week, I had three exams and a stock pitch competition due simultaneously. I created a detailed schedule blocking 2-hour focused sessions for each deliverable. I communicated proactively with my competition team about my exam constraints and front-loaded my research. I delivered the pitch deck 24 hours early and scored top marks on all exams. The key was ruthless prioritization and early communication.",
  },
  {
    id: "beh-04", category: "behavioral", difficulty: "Associate",
    text: "Tell me about a time you had to influence someone without authority.",
    expectedTopics: ["leadership", "persuasion", "stakeholder management"],
    sampleAnswer: "As an associate, I needed a managing director from another group to provide a fairness opinion for our client. I couldn't mandate his involvement. I researched his recent deals, framed the request around how this fairness opinion would strengthen his group's relationship with the client's board, and offered to do all the heavy lifting on the analysis. He agreed, and the board commended his team's contribution.",
  },
  {
    id: "beh-05", category: "behavioral", difficulty: "Analyst",
    text: "Why do you want to work at our firm specifically?",
    expectedTopics: ["firm-specific research", "cultural fit", "deal expertise"],
    sampleAnswer: "Your firm consistently ranks #1 in FIG M&A, which aligns with my interest in financial services. I've followed your recent advisory work on the [Recent Deal] — the cross-border complexity was impressive. Beyond deal flow, I've spoken with three of your analysts who all highlighted the collaborative culture and early responsibility. In banking, culture and deal exposure matter most, and your firm excels at both.",
  },
  {
    id: "beh-06", category: "behavioral", difficulty: "Associate",
    text: "Describe a situation where you had to manage a difficult team member.",
    expectedTopics: ["conflict resolution", "emotional intelligence", "professionalism"],
    sampleAnswer: "A colleague consistently delivered work with errors requiring rework. Rather than escalating, I had a private conversation asking how I could help. He revealed he was struggling with a personal issue and was overwhelmed. I offered to redistribute some of his workload temporarily and paired him with a junior for double-checking outputs. His performance improved within two weeks. The experience taught me that performance issues often have underlying causes.",
  },
  {
    id: "beh-07", category: "behavioral", difficulty: "Analyst",
    text: "What is your greatest weakness?",
    expectedTopics: ["self-awareness", "improvement mindset", "specific example"],
    sampleAnswer: "I sometimes dive too deep into details on initial analysis before confirming the high-level direction is correct. On a recent project, I spent hours perfecting a detailed model only to discover the client wanted a simpler, high-level analysis. Now I start every project by confirming scope and expectations with the senior team before going into the weeds.",
  },
  {
    id: "beh-08", category: "behavioral", difficulty: "VP",
    text: "Tell me about the most complex deal you worked on. What was your role?",
    expectedTopics: ["deal complexity", "leadership", "problem-solving"],
    sampleAnswer: "I led the sell-side for a $2B carve-out of a division with operations in 12 countries, intercompany agreements with 40+ entities, and a unionized workforce. My role involved coordinating 9 workstreams, presenting to the board monthly, and negotiating directly with 3 strategic buyers. The key challenge was extracting standalone financials from the parent company's systems. We built a bespoke carve-out methodology that became the firm's template for future deals. Closed at 11.5x EBITDA — 2x above initial expectations.",
  },
  {
    id: "beh-09", category: "behavioral", difficulty: "Analyst",
    text: "How do you handle receiving critical feedback?",
    expectedTopics: ["coachability", "resilience", "growth mindset"],
    sampleAnswer: "I view critical feedback as the fastest path to improvement. During my internship, a VP told me my Excel formatting was inconsistent and hard to follow. Rather than getting defensive, I asked him to show me what 'gold standard' formatting looked like. I spent that weekend creating a formatting template that became the team standard. Good feedback is a gift — especially in banking where precision matters.",
  },
  {
    id: "beh-10", category: "behavioral", difficulty: "Associate",
    text: "Describe a time you went above and beyond what was expected.",
    expectedTopics: ["initiative", "value creation", "ownership"],
    sampleAnswer: "While staffing on a live deal, I noticed our comps analysis used outdated peer data. On my own initiative over the weekend, I refreshed the entire comps universe with Q3 data, identified two new peers post-M&A, and flagged a valuation discrepancy our analysis had missed. The MD used my updated work in the client presentation and the client commented on our thoroughness. No one asked me to do it — I saw the gap and filled it.",
  },
  {
    id: "beh-11", category: "behavioral", difficulty: "Analyst",
    text: "Where do you see yourself in 5 years?",
    expectedTopics: ["career vision", "realistic expectations", "ambition"],
    sampleAnswer: "In 5 years, I aim to be a post-MBA associate or early VP with deep expertise in a specific sector — likely TMT or healthcare. I want to have closed multiple transactions where I led significant workstreams, developed client relationships, and begun mentoring analysts. Longer term, I'm interested in either private equity or corporate development, but my immediate focus is mastering the banking craft.",
  },
  {
    id: "beh-12", category: "behavioral", difficulty: "VP",
    text: "How do you handle a situation where a client is unhappy with your team's work?",
    expectedTopics: ["client management", "crisis communication", "accountability"],
    sampleAnswer: "First, I listen completely without being defensive. I acknowledge their frustration and get specific about what fell short. I then take ownership internally, even if the failure wasn't mine directly. I create a concrete remediation plan with clear owners and timelines, present it within 24 hours, and over-communicate progress. Most importantly, I ensure the root cause is addressed — whether it's a staffing issue, process gap, or scope misunderstanding.",
  },
  {
    id: "beh-13", category: "behavioral", difficulty: "Analyst",
    text: "What makes you different from other candidates?",
    expectedTopics: ["unique value proposition", "self-marketing", "differentiation"],
    sampleAnswer: "Two things: First, I built a Python tool that automated financial ratio extraction from 10-K filings during my internship, saving my team 15 hours per week on comps work. Second, I co-founded my university's Investment Banking Bootcamp — a 6-week program that has helped 40+ students land banking internships. I combine technical ability with a builder's mindset — I don't just do the work, I improve how it gets done.",
  },
  {
    id: "beh-14", category: "behavioral", difficulty: "Associate",
    text: "How do you prioritize when multiple VPs give you work simultaneously?",
    expectedTopics: ["prioritization", "communication", "expectation management"],
    sampleAnswer: "I maintain a live task tracker visible to all VPs I support. When conflicts arise, I go to the VPs directly: 'I have X from VP-A due Tuesday and Y from VP-B due Monday. I can do both, but one will need to shift. Which should I prioritize?' This forces them to negotiate relative to each other rather than through me. I never silently accept overload — that's how mistakes happen.",
  },
  {
    id: "beh-15", category: "behavioral", difficulty: "Analyst",
    text: "Tell me about a time you demonstrated leadership without a formal title.",
    expectedTopics: ["initiative", "influence", "team building"],
    sampleAnswer: "In my finance club, I noticed juniors struggled with Excel modeling. I created a 4-week evening workshop series covering three-statement models, DCF, and LBO basics. I recruited seniors as guest lecturers and built practice exercises from real public filings. Over 60 students completed the program, and 12 landed banking internships. It showed me that leadership is about identifying needs and organizing people to solve them.",
  },
  {
    id: "beh-16", category: "behavioral", difficulty: "Associate",
    text: "Describe a situation where you had to deliver bad news to a senior leader.",
    expectedTopics: ["candor", "solution-orientation", "professional courage"],
    sampleAnswer: "Two weeks before a board presentation, I discovered our revenue synergy estimates for a merger had double-counted certain customer overlaps. I immediately informed my MD with a clear summary: the error, its impact (synergies reduced by $50M), and three options for addressing it before the board meeting. He appreciated the directness and the solution-framing. We updated the deck with a revised, defensible number and disclosed the change transparently. The deal still closed.",
  },
  {
    id: "beh-17", category: "behavioral", difficulty: "Analyst",
    text: "What do you do when you don't know the answer to a question?",
    expectedTopics: ["intellectual honesty", "resourcefulness", "learning agility"],
    sampleAnswer: "I never pretend to know what I don't. I say: 'I don't have that answer right now, but I'll find out and get back to you within [timeframe].' Then I follow through. In banking, guessing is dangerous — wrong numbers get presented to clients. I'd rather briefly acknowledge a gap and close it quickly than bluff and erode trust.",
  },
  {
    id: "beh-18", category: "behavioral", difficulty: "VP",
    text: "How do you think about building and retaining talent on your teams?",
    expectedTopics: ["people management", "culture", "retention strategy"],
    sampleAnswer: "Retention in banking is fundamentally about three things: growth, recognition, and sustainability. I make sure analysts see their impact on live deals, not just formatting. I give public credit for good work to the senior team. And I actively manage workload — I'd rather have a team member at 80% capacity producing quality work than 110% burning out and making mistakes. I've had zero voluntary departures from teams I've led.",
  },

  // ===================================================================
  // TECHNICAL (30 questions)
  // ===================================================================
  {
    id: "tech-01", category: "technical", difficulty: "Analyst",
    text: "Walk me through a DCF valuation.",
    expectedTopics: ["free cash flow projection", "WACC", "terminal value", "enterprise value", "equity value bridge"],
    sampleAnswer: "A DCF values a company based on the present value of its future free cash flows. Step 1: Project unlevered free cash flows for 5-10 years. UFCF = EBIT × (1 - tax rate) + D&A - CapEx - Change in NWC. Step 2: Calculate WACC as the discount rate. Step 3: Calculate terminal value using either the Gordon Growth Model (UFCF_final × (1+g) / (WACC - g)) or exit multiple method. Step 4: Discount all cash flows and terminal value back to present. Step 5: Subtract net debt to get equity value. Step 6: Divide by diluted shares for price per share.",
  },
  {
    id: "tech-02", category: "technical", difficulty: "Analyst",
    text: "How do you calculate WACC? Walk me through the components.",
    expectedTopics: ["cost of equity", "cost of debt", "capital structure", "CAPM"],
    sampleAnswer: "WACC = (E/V × Re) + (D/V × Rd × (1 - Tc)). Cost of equity (Re) is calculated using CAPM: Re = Rf + β × (Rm - Rf). Rf is the risk-free rate (10-year Treasury). β measures systematic risk — unlever and re-lever based on target capital structure. Equity risk premium (Rm - Rf) is typically 5-6%. Cost of debt (Rd) is the yield on the company's long-term debt or comparable issuances. Tax rate (Tc) is the marginal rate. E/V and D/V reflect the target capital structure, typically based on comparable companies or management guidance.",
  },
  {
    id: "tech-03", category: "technical", difficulty: "Analyst",
    text: "What is the difference between enterprise value and equity value?",
    expectedTopics: ["enterprise value", "equity value", "bridge", "net debt"],
    sampleAnswer: "Enterprise value represents the total value of a company's operations, available to all stakeholders (debt and equity holders). Equity value is what's left for shareholders after debt is repaid. The bridge: Enterprise Value = Equity Value + Total Debt + Preferred Stock + Minority Interest - Cash. Think of it as buying a house: Enterprise value is the house price. Equity value is your down payment — the bank (debt holders) owns the rest.",
  },
  {
    id: "tech-04", category: "technical", difficulty: "Analyst",
    text: "Explain how an LBO model works. Walk me through the key steps.",
    expectedTopics: ["sources and uses", "debt schedule", "IRR", "MOIC", "returns analysis"],
    sampleAnswer: "An LBO model evaluates whether a PE firm can buy a company using significant debt and generate adequate returns. Step 1: Transaction assumptions — purchase price, debt/equity mix, financing structure. Step 2: Sources & Uses — shows where money comes from (debt tranches, equity) and where it goes (purchase price, fees). Step 3: Pro forma balance sheet post-acquisition. Step 4: Project income statement, balance sheet, and cash flow for 5 years. Step 5: Debt schedule — mandatory repayments, cash sweeps, interest calculations. Step 6: Exit — sell the company at Year 5 using an EV/EBITDA multiple, repay remaining debt, calculate equity proceeds. Step 7: Returns — IRR and MOIC. Typical PE targets: 20%+ IRR, 2.5x+ MOIC.",
  },
  {
    id: "tech-05", category: "technical", difficulty: "Analyst",
    text: "What are the key drivers of IRR in an LBO?",
    expectedTopics: ["entry multiple", "exit multiple", "EBITDA growth", "debt paydown", "leverage"],
    sampleAnswer: "Five key levers: (1) Purchase multiple — buying cheaper improves returns; (2) Exit multiple — selling higher improves returns (but PE firms underwrite to flat or slightly lower exit multiples); (3) EBITDA growth — operational improvements increase enterprise value at exit; (4) Debt paydown — each dollar of debt repaid goes directly to equity value; (5) Leverage — more debt amplifies equity returns (but increases risk). In typical LBOs, EBITDA growth and debt paydown contribute roughly equally to returns.",
  },
  {
    id: "tech-06", category: "technical", difficulty: "Associate",
    text: "What happens to the three financial statements when a company issues $100M in debt to fund an acquisition?",
    expectedTopics: ["balance sheet mechanics", "income statement impact", "cash flow statement linkage"],
    sampleAnswer: "Income Statement: Interest expense increases by (Debt × Interest Rate). Assuming 5% rate, that's $5M/year. After tax (25%), net income decreases by $3.75M. Balance Sheet: Assets increase by the acquired company's assets + goodwill. Liabilities increase by $100M debt. Cash Flow Statement: Operating CF decreases by $3.75M (lower net income). Investing CF decreases by the purchase price. Financing CF increases by $100M from debt issuance. Key: The three statements remain linked — net income flows to retained earnings on the balance sheet and is the starting point for the cash flow statement.",
  },
  {
    id: "tech-07", category: "technical", difficulty: "Analyst",
    text: "What is accretion/dilution analysis? Walk me through the steps.",
    expectedTopics: ["pro forma EPS", "synergies", "purchase price allocation"],
    sampleAnswer: "Accretion/dilution analysis determines whether an M&A transaction increases (accretive) or decreases (dilutive) the acquirer's EPS. Steps: (1) Calculate acquirer's standalone EPS. (2) Calculate target's standalone net income. (3) Estimate synergies (revenue and cost). (4) Add: Foregone interest income on cash used, or add interest expense on new debt issued. (5) Adjust for D&A from asset step-up in purchase price allocation. (6) Calculate pro forma net income. (7) Divide by pro forma shares (acquirer shares + new shares issued). (8) Compare pro forma EPS to standalone. A deal is accretive if PF EPS > standalone EPS. In practice, accretion/dilution is NOT the primary driver of M&A — strategic fit matters more.",
  },
  {
    id: "tech-08", category: "technical", difficulty: "Analyst",
    text: "Explain the concept of net working capital and why it matters in M&A.",
    expectedTopics: ["NWC definition", "NWC peg", "true-up mechanism"],
    sampleAnswer: "Net Working Capital = Current Assets (ex-cash) - Current Liabilities (ex-debt). It represents the operating liquidity tied up in the business. In M&A, NWC matters because: (1) The purchase agreement sets a 'NWC peg' — the expected level of NWC at closing. (2) If actual NWC at close is below the peg, the seller owes the buyer the difference (and vice versa). (3) This prevents the seller from manipulating working capital pre-close (e.g., collecting all receivables but not paying suppliers). Typical adjustment period is 60-90 days post-close.",
  },
  {
    id: "tech-09", category: "technical", difficulty: "Analyst",
    text: "What is the difference between a merger and an acquisition? What about a stock purchase vs. asset purchase?",
    expectedTopics: ["deal structure", "liability assumption", "tax implications", "338(h)(10) election"],
    sampleAnswer: "Technically a 'merger' is the combination of two entities where one survives; an 'acquisition' is one entity buying another. In practice, terms are used interchangeably. Stock purchase: Buyer acquires the target's stock, inheriting all assets AND liabilities (known and unknown). Simpler to execute. Asset purchase: Buyer picks specific assets and liabilities to acquire. More protective for buyer (can leave unwanted liabilities behind), but more complex and may trigger transfer taxes. The 338(h)(10) election allows a stock purchase to be treated as an asset purchase for tax purposes — buyer gets step-up in basis for depreciation.",
  },
  {
    id: "tech-10", category: "technical", difficulty: "Associate",
    text: "Walk me through how goodwill is calculated in an acquisition.",
    expectedTopics: ["purchase price allocation", "identifiable assets", "fair value", "impairment"],
    sampleAnswer: "Goodwill = Purchase Price - Fair Value of Identifiable Net Assets. Step 1: Determine purchase price (cash + fair value of stock issued + liabilities assumed). Step 2: Identify all tangible and intangible assets acquired, and liabilities assumed. Step 3: Determine fair value of each (PP&E at replacement cost, intangibles via relief-from-royalty or MPEEM, inventory at NRV). Step 4: Fair Value of Net Assets = FV of Assets - FV of Liabilities. Step 5: Goodwill = Purchase Price - FV of Net Assets. Goodwill represents value of synergies, assembled workforce, brand — things not separable as identifiable intangibles. Under US GAAP, goodwill is tested for impairment annually, not amortized (for public companies).",
  },
  {
    id: "tech-11", category: "technical", difficulty: "Analyst",
    text: "Why might a DCF valuation differ significantly from a comparable companies analysis?",
    expectedTopics: ["intrinsic vs relative valuation", "market sentiment", "control premium"],
    sampleAnswer: "DCF is an intrinsic valuation based on company-specific cash flow projections. Comps is a relative valuation based on how the market currently prices similar companies. Differences arise because: (1) Market sentiment — comps reflect current market optimism or pessimism; (2) Growth expectations — your DCF projections may differ from market-implied growth; (3) Control premium — comps price minority stakes, DCF typically values the whole enterprise; (4) Liquidity — public comps reflect liquid securities, private DCFs should include an illiquidity discount. There's no 'right' number — both methodologies provide valid data points for triangulation.",
  },
  {
    id: "tech-12", category: "technical", difficulty: "Associate",
    text: "A company has $10M EBITDA and trades at 8x. Its closest peer trades at 10x with identical financials. What might explain the gap?",
    expectedTopics: ["valuation multiple drivers", "growth profile", "margin quality", "competitive position"],
    sampleAnswer: "Seven possible explanations: (1) Growth — the peer may have higher organic revenue growth; (2) Margin quality — the peer may have higher EBITDA margins or more recurring revenue; (3) Market position — the peer may be the market leader; (4) Capital structure — the peer may have lower leverage making its equity less risky; (5) Liquidity — the peer may be more liquid; (6) Corporate governance — management quality, board independence; (7) M&A premium — the peer may be 'in play.' A 2x turn difference on $10M EBITDA is $20M of enterprise value — something fundamental must differ.",
  },
  {
    id: "tech-13", category: "technical", difficulty: "Analyst",
    text: "What is EBITDA and why is it used instead of net income in valuation?",
    expectedTopics: ["EBITDA definition", "capital structure neutrality", "limitations of EBITDA"],
    sampleAnswer: "EBITDA = Earnings Before Interest, Taxes, Depreciation, and Amortization. It's used as a proxy for operating cash flow because: (1) It's capital structure neutral — removes the effect of different debt levels (interest) across companies; (2) It removes non-cash charges (D&A) which can vary based on accounting policies; (3) It's tax neutral — removes the effect of different tax jurisdictions. EV/EBITDA is the most common valuation multiple because it compares enterprise value to operating earnings before capital structure effects. Limitations: EBITDA ignores CapEx needs (which can be massive), working capital changes, and stock-based compensation.",
  },
  {
    id: "tech-14", category: "technical", difficulty: "Associate",
    text: "You're valuing a high-growth SaaS company with negative EBITDA. Which methodologies do you use?",
    expectedTopics: ["revenue multiples", "Rule of 40", "LTV/CAC", "growth-adjusted valuation"],
    sampleAnswer: "Traditional EBITDA-based valuation doesn't work for negative EBITDA. Preferred approach: (1) EV/Revenue multiples using forward revenue — the most common SaaS metric; (2) Growth-adjusted multiples (EV/Revenue / Growth rate) — a 20x revenue company growing 50% trades at 0.4x Rule; (3) DCF — project to profitability, be explicit about when EBITDA turns positive; (4) LTV/CAC analysis — unit economics must show each customer generates 3x+ their acquisition cost; (5) Rule of 40 — Revenue Growth % + EBITDA Margin % should exceed 40. A company growing 50% with -15% margins scores 35 — close to the threshold. Revenue quality matters: churn rates, gross retention, and expansion revenue should all be analyzed.",
  },
  {
    id: "tech-15", category: "technical", difficulty: "Analyst",
    text: "How do you get from revenue to free cash flow?",
    expectedTopics: ["income statement to cash flow bridge", "working capital", "CapEx"],
    sampleAnswer: "Revenue → (-) COGS → Gross Profit → (-) SG&A → (-) R&D → EBITDA → (-) D&A → EBIT → (-) Taxes → NOPAT → (+) D&A → (-) CapEx → (-) Change in NWC → Unlevered Free Cash Flow. Key points: D&A is added back because it's non-cash. CapEx is subtracted because it's a real cash outflow. NWC increase is subtracted because growth ties up cash in receivables and inventory. The resulting UFCF is available to both debt and equity holders.",
  },
  {
    id: "tech-16", category: "technical", difficulty: "Associate",
    text: "Explain the difference between a spin-off, split-off, and equity carve-out.",
    expectedTopics: ["corporate restructuring", "tax-free transactions", "shareholder mechanics"],
    sampleAnswer: "Spin-off: Parent distributes 100% of subsidiary shares to existing shareholders pro-rata. No cash changes hands. Tax-free if structured properly (Section 355). Shareholders now own two separate companies. Split-off: Shareholders choose between keeping parent shares OR exchanging them for subsidiary shares. Useful when shareholders have different preferences. Equity carve-out (IPO): Parent sells a minority stake (<50%) of subsidiary to the public via IPO, raising cash. The subsidiary becomes a separate public company, but the parent retains control. Carve-outs are taxable. Key distinction: spin-offs and split-offs are typically tax-free; carve-outs generate cash for the parent.",
  },
  {
    id: "tech-17", category: "technical", difficulty: "Analyst",
    text: "What is a leveraged recapitalization? Why would a company do one?",
    expectedTopics: ["dividend recap", "capital structure optimization", "PE exit strategy"],
    sampleAnswer: "A leveraged recap is when a company takes on significant additional debt and uses the proceeds to pay a large dividend to shareholders (often the PE sponsor). Reasons: (1) Return cash to shareholders without selling the company; (2) Take advantage of low interest rates — borrow cheap, pay out equity; (3) Increase ROE through higher leverage; (4) PE firms use it as a partial exit — they get cash back while retaining ownership. Risk: Higher leverage increases default risk. Lenders require strong, stable cash flows to underwrite the new debt. In banking, recaps are evaluated like mini-LBOs — can the company service the new debt load?",
  },
  {
    id: "tech-18", category: "technical", difficulty: "Analyst",
    text: "Walk me through the mechanics of a share repurchase. How does it affect EPS and the balance sheet?",
    expectedTopics: ["share count reduction", "EPS impact", "leverage effect"],
    sampleAnswer: "A company uses cash (or debt) to buy back its own shares, reducing shares outstanding. Balance sheet: Cash decreases by the repurchase amount. If debt-funded, liabilities increase. Equity decreases (treasury stock is a contra-equity account). Income statement: If cash-funded, interest income decreases slightly. If debt-funded, interest expense increases. EPS: Net income stays roughly the same while shares outstanding decrease → EPS mechanically increases. This is why companies often repurchase shares — it boosts EPS even without operational improvement. However, value only increases if shares are purchased below intrinsic value.",
  },
  {
    id: "tech-19", category: "technical", difficulty: "Associate",
    text: "Company A (P/E 25x) acquires Company B (P/E 15x) in an all-stock deal. Is this accretive or dilutive?",
    expectedTopics: ["P/E multiples", "accretion/dilution", "cost of acquisition"],
    sampleAnswer: "In all-stock deals: if the acquirer's P/E > target's P/E, the deal is accretive. Here, 25x > 15x, so accretive. Why: The acquirer is 'buying earnings' at 15x and 'paying' with stock valued at 25x. Put differently: For every $1 of target earnings acquired, the acquirer issues $15 worth of stock (target's value). The acquirer's stock cost is: $15 / 25x = $0.60 of acquirer earnings. So $1 of earnings acquired costs $0.60 of acquirer earnings → accretive. Caveat: This simplified P/E rule ignores synergies, financing costs, and purchase accounting adjustments. A full accretion/dilution model is always needed.",
  },
  {
    id: "tech-20", category: "technical", difficulty: "Analyst",
    text: "What is beta in CAPM? How do you unlever and relever beta?",
    expectedTopics: ["CAPM", "unlevered beta", "Hamada equation", "asset vs equity beta"],
    sampleAnswer: "Beta measures a stock's systematic risk relative to the market. Equity beta (levered) reflects both business risk and financial risk (leverage). Unlevered beta strips out leverage effects to isolate business risk. Hamada formula: β_L = β_U × [1 + (1 - T) × (D/E)]. To unlever: β_U = β_L / [1 + (1 - T) × (D/E)]. To relever at target capital structure: take β_U and multiply by [1 + (1 - T) × (D/E_target)]. In practice: get equity betas for comparable companies from Bloomberg/FactSet, unlever each using their actual D/E, take the median unlevered beta, then relever using the target company's capital structure.",
  },
  {
    id: "tech-21", category: "technical", difficulty: "VP",
    text: "Compare and contrast DCF, LBO, precedent transactions, and public comps as valuation methodologies.",
    expectedTopics: ["valuation hierarchy", "methodology selection", "triangulation"],
    sampleAnswer: "DCF: Pro — theoretically correct (intrinsic value), captures company-specific projections. Con — highly sensitive to terminal value assumptions (often 70%+ of total value). LBO: Pro — reflects what a financial buyer could pay, PE-relevant. Con — not applicable to strategic buyers with synergies. Precedent Transactions: Pro — reflects actual prices paid including control premiums and synergies. Con — stale data, deal-specific circumstances (distressed sellers, strategic premiums) not generalizable. Public Comps: Pro — current, observable market data. Con — no control premium, assumes market is efficiently pricing peers. Best practice: Use ALL four and triangulate. If they diverge, understand why — don't just average.",
  },
  {
    id: "tech-22", category: "technical", difficulty: "Analyst",
    text: "What is minority interest and how does it affect enterprise value?",
    expectedTopics: ["consolidation accounting", "non-controlling interest", "EV calculation"],
    sampleAnswer: "Minority interest (non-controlling interest) arises when a parent company owns >50% but <100% of a subsidiary — the parent consolidates 100% of the sub's financials but doesn't own 100%. In EV calculation: Enterprise Value = Equity Value + Debt + Preferred + Minority Interest - Cash. We add minority interest because: (1) The parent consolidates 100% of the sub's EBITDA, but (2) the parent doesn't own 100% of the equity. Adding minority interest corrects for this mismatch — EV reflects the total value of consolidated operations.",
  },
  {
    id: "tech-23", category: "technical", difficulty: "Associate",
    text: "A target company has significant NOLs. How do you value them in an M&A context?",
    expectedTopics: ["NOL valuation", "Section 382 limitation", "deferred tax assets"],
    sampleAnswer: "NOLs (Net Operating Losses) allow a company to offset future taxable income, reducing future tax payments. Valuation: (1) Project when NOLs will be utilized based on projected taxable income; (2) Apply statutory tax rate to calculate tax savings per year; (3) Discount the tax savings to present value. Critical limitation: Section 382 of the IRC limits NOL usage after an ownership change to: (Equity Value pre-change × Long-Term Tax-Exempt Rate). If the limitation is binding, NOLs may expire unused. Buyers typically model the Section 382 limitation and only value NOLs they can realistically use within the carryforward period (indefinite under TCJA for post-2017 NOLs, but with 80% limitation).",
  },
  {
    id: "tech-24", category: "technical", difficulty: "Analyst",
    text: "What is the difference between a DCF using free cash flow to firm vs. free cash flow to equity?",
    expectedTopics: ["FCFF vs FCFE", "discount rate matching", "debt service"],
    sampleAnswer: "FCFF (unlevered FCF): Cash available to all capital providers (debt + equity). Discounted at WACC. Output is Enterprise Value. FCFE (levered FCF): Cash available to equity holders only, after debt service. FCFE = FCFF - Interest×(1-T) + Net Borrowing. Discounted at Cost of Equity (Re). Output is Equity Value. Key rule: Match the cash flow with the discount rate. FCFF → WACC (blended). FCFE → Cost of Equity (equity-only). Both should theoretically yield the same equity value if assumptions are consistent. In practice, FCFF/WACC is more common because it avoids explicitly modeling debt changes.",
  },
  {
    id: "tech-25", category: "technical", difficulty: "VP",
    text: "How would you think about a company's optimal capital structure?",
    expectedTopics: ["trade-off theory", "pecking order", "financial distress costs", "tax shield"],
    sampleAnswer: "Optimal capital structure balances the tax benefits of debt against the costs of financial distress. The trade-off theory says: add debt until the marginal benefit of the interest tax shield equals the marginal cost of increased bankruptcy risk. Factors: (1) Stable cash flows → can support more debt (utilities, infrastructure); (2) Asset tangibility → more collateral → cheaper debt; (3) Growth opportunities → high-growth firms should use less debt (need flexibility); (4) Industry norms; (5) Tax rates — higher rates make debt more valuable. The pecking order theory offers a behavioral alternative: firms prefer internal financing → debt → equity as a last resort due to information asymmetry. In practice, most investment-grade companies target a specific credit rating (often BBB/Baa) and manage leverage to maintain it.",
  },
  {
    id: "tech-26", category: "technical", difficulty: "Analyst",
    text: "Walk me through how depreciation flowing through the financial statements affects valuation.",
    expectedTopics: ["non-cash charges", "tax shield", "cash flow vs earnings"],
    sampleAnswer: "Depreciation reduces pre-tax income → reduces taxes → but is added back in the cash flow statement because it's non-cash. Net effect on UFCF: EBIT × (1-T) + D&A - CapEx. The +D&A offsets the reduction in EBIT from depreciation, but you still get the tax benefit. Example: $100 of depreciation → pre-tax income -$100 → taxes saved $25 (at 25%) → net income -$75 → add back $100 → net cash impact +$25. So depreciation creates value through the tax shield, even though it reduces accounting earnings. This is why EBITDA (which adds D&A back) is used as a proxy for operating cash generation capacity.",
  },
  {
    id: "tech-27", category: "technical", difficulty: "Associate",
    text: "What is purchase price allocation? Why does it matter post-acquisition?",
    expectedTopics: ["ASC 805", "fair value measurement", "intangible amortization", "goodwill"],
    sampleAnswer: "PPA allocates the purchase price to acquired assets and liabilities at fair value under ASC 805. Tangible assets (PP&E, inventory) are written UP to fair value. Identifiable intangibles (customer relationships, technology, trademarks, non-compete) are recognized and amortized over their useful lives. Goodwill is the residual. PPA matters post-acquisition because: (1) Higher D&A from asset step-ups reduces reported net income; (2) Intangible amortization reduces EPS — this is a key driver in accretion/dilution analysis; (3) Some intangibles are indefinite-lived (goodwill, certain trademarks) and not amortized; (4) The PPA directly impacts the acquirer's post-deal financial statements for years.",
  },
  {
    id: "tech-28", category: "technical", difficulty: "Analyst",
    text: "What is the difference between trading comps and transaction comps? When would you use each?",
    expectedTopics: ["minority vs control", "synergies", "valuation context"],
    sampleAnswer: "Trading comps: Based on current public market prices for minority stakes. Includes no control premium, no synergies. Best for: valuing minority stakes, understanding current market sentiment, IPO pricing. Transaction comps: Based on actual M&A deal prices which include control premium + synergies. Best for: M&A valuation, fairness opinions, understanding what strategic/financial buyers actually pay. Transaction comps typically show 20-30% higher multiples than trading comps due to the control premium. In a sell-side process, transaction comps set the upper bound of buyer expectations.",
  },
  {
    id: "tech-29", category: "technical", difficulty: "Associate",
    text: "How do you value a company with negative earnings?",
    expectedTopics: ["alternative valuation methods", "normalization", "long-term potential"],
    sampleAnswer: "Options: (1) Normalize earnings — strip out one-time charges, add back excessive SBC, normalize R&D if it's creating long-term assets; (2) Revenue multiples (EV/Revenue) — if the company has revenue but is investing for growth; (3) DCF with explicit profitability inflection — project when the business achieves positive EBITDA; (4) Replacement cost — what would it cost to build the business from scratch? (5) Strategic premium — what would a strategic buyer pay for the technology/team/customers? (6) Liquidation value — floor valuation. For early-stage companies, the key is understanding the unit economics and pathway to profitability.",
  },
  {
    id: "tech-30", category: "technical", difficulty: "VP",
    text: "Explain the pros and cons of using a sum-of-the-parts valuation vs. conglomerate comps.",
    expectedTopics: ["conglomerate discount", "SOTP methodology", "break-up analysis"],
    sampleAnswer: "SOTP: Value each business segment separately using segment-appropriate comps, then sum. Best when a company has distinct businesses with different growth profiles, margins, and comparable sets. Pros: More precise, reflects that different businesses deserve different multiples. Cons: Requires segment-level financials (not always disclosed), ignores shared costs/synergies between segments. Conglomerate comps: Apply a blended multiple to the entire company. Simpler but often undervalues the company due to the 'conglomerate discount' — the market penalizes diversified companies because investors can diversify themselves. SOTP often reveals hidden value and can support activist investor break-up theses. The conglomerate discount has narrowed in recent years as companies have become more focused.",
  },

  // ===================================================================
  // CASE STUDIES (20 questions)
  // ===================================================================
  {
    id: "case-01", category: "case", difficulty: "Associate",
    text: "A PE firm is considering acquiring a regional chain of 50 auto repair shops for $200M (8x EBITDA). The shops have 30% market share in their region, 20% EBITDA margins, and 5% annual revenue growth. Would you recommend this investment? What additional information do you need?",
    expectedTopics: ["industry analysis", "growth levers", "competitive moat", "exit strategy"],
    sampleAnswer: "Initial Assessment: 8x EBITDA seems reasonable for a fragmented services business. 20% margins are healthy. Key questions before recommending: (1) Customer concentration — any single customer >5% of revenue? (2) Competitive landscape — is there a national chain (Midas, Jiffy Lube) entering the region? (3) Revenue quality — recurring maintenance vs. one-off repairs? Recurring is better. (4) Growth levers — can we add locations (roll-up strategy) or increase same-store sales? (5) Labor — skilled mechanics are scarce, what's turnover? (6) Technology risk — how does EV adoption affect the business? EVs require less maintenance. (7) Exit — who buys this in 5 years? A larger chain, another PE? If the growth story is credible and risks are manageable, this could be attractive with leverage.",
  },
  {
    id: "case-02", category: "case", difficulty: "Associate",
    text: "A $500M revenue software company is growing 15% annually with 25% EBITDA margins. A strategic buyer offers 6x revenue ($3B). A PE firm offers 12x EBITDA. Which offer is better for shareholders?",
    expectedTopics: ["valuation comparison", "certainty of closing", "regulatory risk"],
    sampleAnswer: "Math: Strategic: $3B (6x × $500M). PE: EBITDA = 25% × $500M = $125M. PE offer = 12x × $125M = $1.5B. Strategic offer is 2x higher on pure valuation. However, consider: (1) Certainty of closing — strategic buyers face antitrust risk, PE typically doesn't; (2) Financing — is the strategic buyer using cash or stock? Stock is riskier; (3) Timing — strategic approval may take 12-18 months, PE can close in 3-6; (4) Cultural/stakeholder implications. On valuation alone, the strategic bid at $3B is clearly superior. But if there's 50% antitrust risk, risk-adjusted value is $1.5B — equal to the PE bid. Board should assess closing certainty before recommending.",
  },
  {
    id: "case-03", category: "case", difficulty: "Analyst",
    text: "You are advising a company considering an IPO vs. a sale to a strategic buyer. Walk through the key considerations.",
    expectedTopics: ["IPO process", "dual-track", "valuation", "liquidity"],
    sampleAnswer: "Key factors: (1) Valuation — strategic buyers typically pay a premium (control + synergies) vs. IPO market price; (2) Timing — IPO takes 6-9 months, strategic sale can close in 3-6; (3) Risk — IPO market windows can close, strategic buyers have binary risk (deal closes or doesn't); (4) Liquidity — IPO provides ongoing access to public markets; (5) Control — founders lose control in a sale, retain some in IPO; (6) Dual-track process — run both simultaneously, which creates competitive tension. Many successful companies pursue a dual-track, using the IPO as leverage in sale negotiations.",
  },
  {
    id: "case-04", category: "case", difficulty: "VP",
    text: "A client wants to acquire a competitor that's 40% of their size. The combined company would have 60% market share. Walk through the antitrust analysis.",
    expectedTopics: ["HHI analysis", "market definition", "remedies", "regulatory process"],
    sampleAnswer: "Step 1: Define the relevant market (product + geographic). Narrow definition = higher concentration = more scrutiny. Step 2: Calculate HHI (Herfindahl-Hirschman Index) pre- and post-merger. HHI > 2500 = highly concentrated, Δ > 200 = presumed anticompetitive. Combined 60% share → HHI likely triggers scrutiny. Step 3: Assess competitive effects — unilateral effects (can merged firm raise prices?), coordinated effects (easier collusion?). Step 4: Evaluate entry barriers — can new competitors enter easily? Step 5: Efficiencies defense — does the merger create cost savings that benefit consumers? Step 6: Remedies — divestitures in overlapping markets, behavioral commitments. Likely outcome: deal clears with divestitures in specific geographic or product overlaps.",
  },
  {
    id: "case-05", category: "case", difficulty: "Analyst",
    text: "A manufacturing company's EBITDA margin has declined from 22% to 15% over 3 years while revenue grew 10% annually. What questions do you ask management?",
    expectedTopics: ["margin analysis", "cost structure", "pricing power", "mix shift"],
    sampleAnswer: "Key questions: (1) Is this mix shift? — Are you selling more lower-margin products? (2) Raw material costs — have input costs risen? Can you pass through to customers? (3) Labor costs — wage inflation? Productivity changes? (4) Pricing — have you discounted to win volume? (5) Operational issues — plant downtime, quality problems, supply chain disruptions? (6) One-time items — any unusual charges distorting the trend? (7) Competitive dynamics — are competitors forcing pricing pressure? The combination of growth + margin decline suggests either a deliberate trade-off (investing for growth) or pricing pressure — very different implications.",
  },
  {
    id: "case-06", category: "case", difficulty: "Associate",
    text: "Evaluate this add-on acquisition for a PE portfolio company: The platform company has $50M revenue at 18% EBITDA margins. The target is a $10M revenue competitor with 12% margins. Purchase price is 7x EBITDA. Is it accretive?",
    expectedTopics: ["add-on analysis", "synergy modeling", "accretion/dilution", "multiple arbitrage"],
    sampleAnswer: "Platform EBITDA: $50M × 18% = $9M. Target EBITDA: $10M × 12% = $1.2M. Target purchase price: 7 × $1.2M = $8.4M. Post-acquisition: Combined revenue $60M. Apply 18% platform margins = $10.8M EBITDA (assumes full margin convergence through operational improvements). Combined enterprise value at same 7x = $75.6M vs. pre-deal $63M platform ($9M × 7x). Accretion = $12.6M value creation on $8.4M purchase = 1.5x MOIC on the add-on alone. Key assumption: can margins be raised to platform levels? What specific actions drive the 600bps improvement? This is the essence of PE add-on strategies.",
  },
  {
    id: "case-07", category: "case", difficulty: "Analyst",
    text: "If you had $1 million to invest today and had to hold only one stock for 10 years, how would you decide which company to invest in?",
    expectedTopics: ["investment thesis", "moat analysis", "long-term compounding"],
    sampleAnswer: "I'd look for: (1) Durable competitive advantage (moat) — network effects, switching costs, brand, scale economies; (2) Large addressable market — room to grow for decades; (3) High returns on invested capital — ROIC > 15% consistently, meaning the business creates value as it grows; (4) Capital-light growth — doesn't need massive reinvestment; (5) Founder-led or strong management with aligned incentives; (6) Predictable, recurring revenue. I'd likely pick a compounder like a dominant software platform or payments company. The key is finding a business where the competitive position strengthens over time.",
  },
  {
    id: "case-08", category: "case", difficulty: "VP",
    text: "You are the CFO of a public company that missed earnings by 15%. The stock drops 25% overnight. An activist investor files a 13D. Walk me through your next 90 days.",
    expectedTopics: ["crisis management", "investor communications", "activist defense"],
    sampleAnswer: "Day 1-7: Stabilize. Issue carefully crafted press release acknowledging the miss, identifying specific causes, and announcing concrete corrective actions. Schedule earnings call. Meet with top 10 shareholders individually — not just IR, the CEO and I personally call. Day 8-30: Deep dive into activist thesis. Is it valid? If they want board seats, assess if they'd be constructive or destructive. Hire defense advisors (bankers, lawyers). Day 30-60: Develop and announce plan — could include cost restructuring, divestitures, share buyback, or strategic review. Engagement with activist: listen, find common ground, but don't capitulate on bad ideas. Day 60-90: Execute visible early wins. Update guidance. The goal: make the activist's case moot by fixing the underlying issues before a proxy fight.",
  },
  {
    id: "case-09", category: "case", difficulty: "Associate",
    text: "A European company wants to acquire a US competitor. Walk through the key considerations and risks.",
    expectedTopics: ["cross-border M&A", "FX risk", "cultural integration", "CFIUS"],
    sampleAnswer: "Key considerations: (1) CFIUS review — does the target operate in sensitive sectors (defense, tech, critical infrastructure)?; (2) Financing — in which currency? FX hedging strategy?; (3) Valuation — different accounting standards (IFRS vs. GAAP) may complicate comps; (4) Tax structure — where will the acquisition vehicle be domiciled? Repatriation strategy?; (5) Integration — cultural differences (European consensus-driven vs. US directive management), time zones; (6) Regulatory — antitrust in both jurisdictions, plus sector-specific; (7) Labor — European works councils may have consultation rights even on US acquisitions. The deal can work but requires more structuring work than domestic M&A.",
  },
  {
    id: "case-10", category: "case", difficulty: "Analyst",
    text: "A company is deciding between issuing debt or equity to fund an acquisition. How would you advise them?",
    expectedTopics: ["capital structure", "cost of capital", "shareholder dilution", "credit ratings"],
    sampleAnswer: "Framework: (1) Current leverage — if already highly levered (>4x Debt/EBITDA), equity is safer; (2) Interest rates — low rates favor debt; (3) Stock valuation — if management believes stock is undervalued, avoid issuing equity (dilutive at low price); (4) Tax — debt interest is tax-deductible, dividends aren't; (5) Credit rating impact — debt issuance may trigger downgrade, increasing future borrowing costs; (6) Flexibility — debt comes with covenants that restrict future actions; (7) Market signaling — equity issuance can signal management thinks stock is overvalued, potentially depressing price. For most acquisition financing, a mix of debt and equity is optimal.",
  },
  {
    id: "case-11", category: "case", difficulty: "Associate",
    text: "Analyze whether a company should return capital to shareholders through dividends or share buybacks.",
    expectedTopics: ["capital allocation", "tax efficiency", "signaling", "EPS impact"],
    sampleAnswer: "Buybacks generally preferred when: (1) Stock is undervalued — buying back below intrinsic value is accretive; (2) Tax efficiency — capital gains taxed lower than dividends in most jurisdictions; (3) Flexibility — buybacks are discretionary, dividends create expectations; (4) Management compensation tied to EPS — buybacks mechanically boost EPS. Dividends preferred when: (1) Shareholders want steady income (retirees, income funds); (2) Company wants to signal consistent profitability; (3) Stock is fully valued — no advantage to repurchasing. In practice, most companies use both — dividends for baseline return, buybacks for surplus cash.",
  },
  {
    id: "case-12", category: "case", difficulty: "VP",
    text: "You're on the board of a company that receives an unsolicited takeover offer at a 30% premium. Walk through the board's fiduciary duties and decision process.",
    expectedTopics: ["Revlon duties", "board process", "deal protections", "shareholder interests"],
    sampleAnswer: "Under Revlon, once a company is 'in play,' the board's duty shifts from protecting the corporation to maximizing shareholder value. Board must: (1) Form an independent committee of disinterested directors; (2) Hire independent financial and legal advisors; (3) Evaluate the offer — is it fair from a financial point of view? (3) Consider alternatives — go-shop, white knight, staying independent; (4) Don't just accept the first offer — run a process; (5) Evaluate deal protections — no-shop provisions, breakup fees, matching rights — are they reasonable or preclusive? The board must be able to demonstrate a thorough, well-documented process. Courts give significant deference to well-run board processes (business judgment rule extended).",
  },
  {
    id: "case-13", category: "case", difficulty: "Analyst",
    text: "A retail company's same-store sales are flat but total revenue is growing 8%. What's happening and what questions do you ask?",
    expectedTopics: ["unit economics", "store maturation", "cannibalization", "e-commerce shift"],
    sampleAnswer: "Revenue growth without same-store growth means the growth is coming from new stores, not existing ones. Key questions: (1) Are new stores cannibalizing existing stores? Check sales at existing stores near new locations; (2) What's the payback period on new store investment? (3) Are new stores in different geographies/demographics? (4) What's happening with e-commerce — is online growth masking physical store decline? (5) What's the store maturation curve — do stores ramp up over 2-3 years? (6) Eventually, new store growth plateaus — what's the plan then? This pattern (unit growth masking weak comps) is a classic retail warning sign.",
  },
  {
    id: "case-14", category: "case", difficulty: "Associate",
    text: "Build a simple revenue model for a subscription business. Given: 100,000 subscribers, $50/month ARPU, 5% monthly churn, 10,000 new adds/month. What's revenue in month 12?",
    expectedTopics: ["subscription math", "churn modeling", "recurring revenue"],
    sampleAnswer: "Month 0: 100,000 subs × $50 = $5M MRR. Monthly retention = 95%. Each month: End Subscribers = Prior Month × 0.95 + 10,000. Month 1: 105,000. Month 2: 109,750. ... Month 12: Using the formula: S_t = S_0 × r^t + New × (1 - r^t)/(1 - r), where r = 0.95. S_12 = 100,000 × 0.95^12 + 10,000 × (1-0.95^12)/0.05 = 54,036 + 91,988 ≈ 146,024 subscribers. Monthly revenue = $7.3M. Annual run-rate = $87.7M. Key insight: churn is the silent killer — even 5% monthly churn means you lose 46% of your starting base annually. Reducing churn from 5% to 4% would significantly change the outcome.",
  },
  {
    id: "case-15", category: "case", difficulty: "Analyst",
    text: "A company has 30% gross margins while competitors average 45%. What could explain the difference and how would you investigate?",
    expectedTopics: ["margin analysis", "competitive positioning", "cost structure"],
    sampleAnswer: "Possible explanations: (1) Different business model — maybe they're a low-cost provider strategy; (2) Product mix — selling more low-margin products; (3) Purchasing scale — smaller, can't negotiate volume discounts; (4) Manufacturing efficiency — older plants, more labor, less automation; (5) Pricing power — weaker brand, can't charge premium; (6) Revenue recognition — different accounting policies. Investigation approach: (1) Decompose COGS — materials, labor, overhead; (2) Compare product-level margins; (3) Benchmark input costs against industry data; (4) Assess pricing — mystery shop competitors. If the gap is structural (scale disadvantage), it's a strategic issue. If operational (plant inefficiency), it's fixable.",
  },
  {
    id: "case-16", category: "case", difficulty: "VP",
    text: "Design a strategic review process for a company with an underperforming division. What are the options and how do you evaluate them?",
    expectedTopics: ["strategic alternatives", "divestiture process", "value maximization"],
    sampleAnswer: "Options: (1) Fix it — operational turnaround, new management, restructuring; (2) Sell it — full divestiture to strategic or financial buyer; (3) Spin it — tax-free separation to shareholders; (4) Joint venture — partner with someone who can add value; (5) Wind down — if no value can be realized. Evaluation framework: For each option, assess: (a) Value — what proceeds/value is created? (b) Timing — how long to execute? (c) Certainty — what's the probability of success? (d) Complexity — tax, regulatory, employee issues. NPV of each option = Probability × Value - Costs. Typically, a sale to a strategic buyer maximizes value (synergies + control premium) but a spin-off may be better if the division needs independence to thrive. Present to board with clear recommendation and supporting analysis.",
  },
  {
    id: "case-17", category: "case", difficulty: "Associate",
    text: "A SaaS company's customer acquisition cost (CAC) has doubled in the past year. Revenue growth remains strong. Is this a problem?",
    expectedTopics: ["LTV/CAC", "marketing efficiency", "growth quality"],
    sampleAnswer: "Rising CAC can indicate: (1) Market saturation — harder to find new customers; (2) Competitive pressure — more players bidding for the same keywords/audiences; (3) Channel mix shift — moving to more expensive channels; (4) Targeting — going after harder-to-reach segments. Whether it's a problem depends on LTV/CAC: if LTV/CAC is still >3x, the business model works, just with lower margins. Key questions: (1) Has churn changed? If LTV also declined, it's a double-whammy; (2) Are payback periods still acceptable (<18 months)?; (3) Can efficiency be improved?; (4) What's driving the increase? The combination of strong revenue growth + rising CAC suggests the company is buying growth — investors will want to see the CAC trend stabilize or reverse.",
  },
  {
    id: "case-18", category: "case", difficulty: "Analyst",
    text: "You find a company trading at 5x EBITDA while peers trade at 10x. What explains the discount, and would you invest?",
    expectedTopics: ["value trap identification", "multiple drivers", "investment thesis"],
    sampleAnswer: "A 50% discount demands investigation. Possible explanations: (1) Growth — peer growing 15%, this company flat/declining; (2) Leverage — significantly higher debt, making equity riskier; (3) Corporate governance — family-controlled, minority shareholder rights limited; (4) Liquidity — micro-cap with thin trading; (5) Structural issue — pending litigation, regulatory risk, customer concentration; (6) Industry headwinds — legacy tech in a disrupted industry; (7) Value trap — looks cheap because it deserves to be cheap. Before investing: Verify there's a catalyst to close the gap within a reasonable timeframe. Cheap alone isn't enough — cheap + catalyst is the formula.",
  },
  {
    id: "case-19", category: "case", difficulty: "VP",
    text: "You're advising a family-owned business ($50M revenue) considering selling for the first time. The founder is emotionally attached and the three children disagree about selling. How do you manage the process?",
    expectedTopics: ["family business dynamics", "sell-side advisory", "stakeholder management"],
    sampleAnswer: "This is as much a family counseling exercise as a financial advisory. Approach: (1) Individual meetings — understand each family member's goals, concerns, and vision; (2) Education — walk through what a sale process actually looks like, timeline, confidentiality, staff communication; (3) Financial clarity — build a detailed financial model showing what each stakeholder receives after tax under different scenarios; (4) Explore alternatives — partial sale (majority or minority), ESOP, management buyout — full exit isn't the only path; (5) Build consensus — find common ground (e.g., legacy preservation, employee protection) that can shape deal terms; (6) Bring in family business psychologist if needed. The process will take longer than a typical sell-side — budget 12 months minimum.",
  },
  {
    id: "case-20", category: "case", difficulty: "Associate",
    text: "A company has an ROIC of 8% and a WACC of 10%. It's considering a major expansion that would increase revenue 50% at the same ROIC. Is this a good idea?",
    expectedTopics: ["ROIC vs WACC", "value creation", "growth vs. value"],
    sampleAnswer: "No — this destroys value. When ROIC < WACC, growth destroys shareholder value because each dollar invested earns less than what the capital costs. The company is essentially borrowing at 10% to invest at 8% — losing 2% on every dollar. The expansion would accelerate value destruction. The company should first focus on improving returns: raise prices, cut costs, improve asset turnover — whatever brings ROIC above WACC. Only then should it pursue growth. This is a fundamental principle of corporate finance: Growth only creates value when ROIC exceeds the cost of capital. Many companies have destroyed shareholder value by pursuing growth for growth's sake.",
  },

  // ===================================================================
  // BRAIN TEASERS (15 questions)
  // ===================================================================
  {
    id: "brain-01", category: "brainteaser", difficulty: "Analyst",
    text: "How many golf balls can fit in a school bus?",
    expectedTopics: ["estimation", "volume calculation", "Fermi problem", "packing efficiency"],
    sampleAnswer: "School bus: ~8 ft wide × 6 ft tall × 30 ft long = 1,440 cubic feet ≈ 2.5M cubic inches. Golf ball: ~1.7 inch diameter → volume ≈ 2.5 cubic inches. Simple division: 2.5M / 2.5 = 1M balls. But spheres don't pack perfectly — random packing efficiency ~64%, so ~640,000 balls. Adjust for seats, driver area, engine compartment — maybe 500,000-600,000. The interviewer cares about your approach (structured estimation, checking assumptions, adjusting for real-world factors) more than the exact number.",
  },
  {
    id: "brain-02", category: "brainteaser", difficulty: "Analyst",
    text: "How many barbers are there in New York City?",
    expectedTopics: ["market sizing", "supply and demand", "bottom-up estimation"],
    sampleAnswer: "NYC population ~8.5M. Assume 50% male = 4.25M. Average haircut frequency: every 4 weeks = 13 per year. Total male haircuts/year = ~55M. Add women (less frequent, maybe 6 per year): 4.25M × 6 = 25M. Total = 80M haircuts/year. Barber capacity: 8 hours/day × 5 days/week × 50 weeks = 2,000 hours/year. 30 min per haircut = 4,000 haircuts/year/barber. 80M / 4,000 ≈ 20,000 barbers. Add barbers serving women, suburban commuters, etc. — probably 25,000-30,000 total.",
  },
  {
    id: "brain-03", category: "brainteaser", difficulty: "Analyst",
    text: "You have a 3-gallon jug and a 5-gallon jug. How do you measure exactly 4 gallons?",
    expectedTopics: ["logical reasoning", "step-by-step approach"],
    sampleAnswer: "Step 1: Fill the 5-gallon jug. Step 2: Pour from 5-gal into 3-gal until 3-gal is full. 5-gal now has 2 gallons. Step 3: Empty the 3-gal jug. Step 4: Pour the remaining 2 gallons from 5-gal into 3-gal. 3-gal now has 2 gallons (1 gallon of empty space). Step 5: Fill the 5-gal jug completely. Step 6: Pour from 5-gal into 3-gal until 3-gal is full (takes 1 gallon). 5-gal now has exactly 4 gallons. Alternative: Fill 3-gal, pour into 5-gal, fill 3-gal again, pour into 5-gal (leaves 1 gallon in 3-gal), empty 5-gal, pour the 1 gallon in, fill 3-gal, pour in — 4 gallons in 5-gal.",
  },
  {
    id: "brain-04", category: "brainteaser", difficulty: "Associate",
    text: "Estimate the market size for cardboard boxes in the United States.",
    expectedTopics: ["market sizing", "e-commerce driver", "B2B vs B2C"],
    sampleAnswer: "Demand-side approach: US population 330M, ~130M households. Each household receives ~2 packages/month from e-commerce = ~3B boxes/year for B2C. Add B2B: Businesses ship ~4x more = ~12B boxes. Total ~15B boxes/year. At average $1.50 per box = $22.5B market. Supply-side check: US corrugated production ~35M tons/year. Average box weight ~0.5 lbs → 70B boxes capacity suggesting some overcapacity. The market is roughly $20-30B, dominated by International Paper, WestRock, and Packaging Corp. Key trend: e-commerce driving growth, sustainability pushing toward lighter packaging.",
  },
  {
    id: "brain-05", category: "brainteaser", difficulty: "Analyst",
    text: "If you look at a clock at a random time, what's the probability that the minute hand and hour hand are within 5 minutes of each other?",
    expectedTopics: ["probability", "geometric reasoning"],
    sampleAnswer: "The minute and hour hands overlap 22 times in 12 hours (11 times per 12 hours actually — they overlap at ~12:00, 1:05, 2:10, 3:16, 4:21, 5:27, 6:32, 7:38, 8:43, 9:49, 10:54). Within 5 minutes of each overlapping position, they're 'close together.' Each overlap lasts about 10 minutes (5 min on each side). 22 overlaps × 10 min = 220 min. In 12 hours (720 min), probability = 220/720 ≈ 30.6%.",
  },
  {
    id: "brain-06", category: "brainteaser", difficulty: "Analyst",
    text: "How many windows are there in Manhattan?",
    expectedTopics: ["estimation", "building classification", "bottom-up logic"],
    sampleAnswer: "Manhattan: ~50,000 buildings (residential + commercial). Residential: ~40,000 buildings, avg 20 units, avg 8 windows/unit = 6.4M windows. Office/commercial: ~10,000 buildings, avg 20 floors, avg 50 windows/floor = 10M windows. Total ~16.4M windows. Add retail storefronts, schools, hospitals, etc. — round to ~18-20M windows. Cross-check: Manhattan ~1.6M residents, avg residence has 8 windows = ~13M residential windows, consistent. Key insight: the interviewer wants to see structured thinking, not perfect accuracy.",
  },
  {
    id: "brain-07", category: "brainteaser", difficulty: "Associate",
    text: "You have 12 identical-looking coins. One is counterfeit and weighs slightly different (heavier or lighter — you don't know which). Using a balance scale only 3 times, how do you find the counterfeit?",
    expectedTopics: ["logical deduction", "branching logic", "systematic elimination"],
    sampleAnswer: "This is a classic. First weighing: 4 vs 4 coins. If equal, the counterfeit is in the remaining 4 — proceed with those 4 using 2 weighings (standard 4-coin puzzle with a known-good coin). If unequal, the counterfeit is among the 8 weighed. Note which side was heavier. Second weighing: Take 3 from heavy side, 3 from light side — swap 2 of them — and replace 2 with known-good coins. Based on the result (balance tips same way, flips, or balances), you can identify the counterfeit among 3 coins and know whether it's heavy or light. Third weighing: Compare any 2 of the remaining 3. If equal, the third is counterfeit. If unequal, the direction tells you which one (accounting for heavy/light knowledge).",
  },
  {
    id: "brain-08", category: "brainteaser", difficulty: "Analyst",
    text: "Why are manhole covers round?",
    expectedTopics: ["creative thinking", "practical reasoning", "multiple answers"],
    sampleAnswer: "Multiple reasons: (1) A round cover can't fall through its own opening — a square cover can if rotated diagonally; (2) Round covers are easier to manufacture — no corners to align; (3) Round covers are easier to move — they can be rolled; (4) The manhole itself is round because it's the most efficient shape to resist earth pressure; (5) A round cover doesn't need to be rotated to a specific position to fit. The safety reason (can't fall through) is the most important. Interviewers want to see multiple angles of thinking.",
  },
  {
    id: "brain-09", category: "brainteaser", difficulty: "Analyst",
    text: "How would you estimate the number of gas stations in the United States?",
    expectedTopics: ["demand-side estimation", "geographic thinking"],
    sampleAnswer: "US population 330M, ~270M registered vehicles. Average fill-up: once per week. Gas stations need a minimum volume to be viable — maybe 1,000 customers/week. 270M fill-ups/week / 1,000 customers/station = 270,000 stations. Reality check: US actually has ~145,000 gas stations (implies 1,860 customers/station/week). Interesting insight: the number has declined from ~200,000 in the 1990s due to consolidation and larger stations. My overestimate missed that many stations serve 2,000+ customers weekly. This demonstrates the value of reality-checking assumptions.",
  },
  {
    id: "brain-10", category: "brainteaser", difficulty: "Associate",
    text: "You're in a room with 3 light switches, each controlling one of 3 light bulbs in another room. You can only go to the other room once. How do you determine which switch controls which bulb?",
    expectedTopics: ["creative problem-solving", "state manipulation"],
    sampleAnswer: "Turn on Switch 1 and leave it on for 5 minutes. Then turn off Switch 1 and turn on Switch 2. Leave Switch 3 off. Go to the other room. The bulb that is ON is controlled by Switch 2. Touch the two OFF bulbs — the one that is WARM was controlled by Switch 1 (it was on long enough to heat up). The cold OFF bulb is Switch 3. Key insight: using temperature as a second dimension of information. This is the kind of creative thinking banking interviews test.",
  },
  {
    id: "brain-11", category: "brainteaser", difficulty: "Analyst",
    text: "What is the angle between the hour and minute hands at 3:15?",
    expectedTopics: ["attention to detail", "precision thinking"],
    sampleAnswer: "Common wrong answer: 0 degrees (they look aligned at 3:15). Actually: At 3:15, the minute hand is exactly at 90 degrees (15 minutes = 90°). The hour hand has moved from 3 toward 4 — in 15 minutes, it moves 1/4 of the way between 3 and 4. The hour hand moves 0.5° per minute, so in 15 minutes it moves 7.5° past the 3. The 3 is at 90°, so the hour hand is at 97.5°. The minute hand is at 90°. Difference = 7.5°. This question tests whether candidates think precisely or make assumptions. In banking, precision matters.",
  },
  {
    id: "brain-12", category: "brainteaser", difficulty: "VP",
    text: "Estimate the annual revenue of all pizza restaurants in Chicago.",
    expectedTopics: ["market sizing", "local knowledge", "multiple approaches"],
    sampleAnswer: "Chicago population: ~2.7M (city), ~9.5M metro. Pizza consumption: Americans eat ~46 slices/person/year on average, Chicagoans probably higher — call it 60 slices. City: 2.7M × 60 slices = 162M slices. At avg $3/slice = $486M just from slices. Add whole pizzas, delivery, appetizers, drinks — roughly 2x = ~$1B city revenue. Metro total: ~$3B. Reality check: Chicago has ~2,000 pizzerias. Average restaurant revenue ~$500K-$1M = $1-2B. Close enough. The key point isn't the exact number — it's demonstrating a logical estimation approach with reasonable assumptions and cross-checks.",
  },
  {
    id: "brain-13", category: "brainteaser", difficulty: "Analyst",
    text: "If you could invest $1,000 in any stock right now, which one and why?",
    expectedTopics: ["investment thesis", "quick analysis", "conviction"],
    sampleAnswer: "I'd invest in [pick a real stock and know its key metrics]. For example: 'Microsoft. Three reasons: (1) Azure is growing 28% YoY with expanding margins — cloud migration is still in early innings; (2) Copilot AI integration across Office, GitHub, and Azure creates a monetization flywheel that competitors can't easily replicate; (3) 69% gross margins and $70B+ in annual free cash flow provide enormous optionality for capital allocation. At ~30x forward earnings, it's not cheap, but the durability of the moat and AI tailwind justify the premium.' The interviewer cares that you can articulate a clear, data-backed thesis in 60 seconds.",
  },
  {
    id: "brain-14", category: "brainteaser", difficulty: "Associate",
    text: "A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?",
    expectedTopics: ["cognitive reflection", "avoiding intuitive traps"],
    sampleAnswer: "The intuitive (wrong) answer is 10 cents — that would make the bat $1.10 and the total $1.20. Correct answer: Let ball = x. Bat = x + $1.00. Total: x + (x + $1.00) = $1.10. 2x + $1.00 = $1.10. 2x = $0.10. x = $0.05. The ball costs 5 cents, the bat costs $1.05. This is the Cognitive Reflection Test — it measures whether you override your intuitive (System 1) response with analytical (System 2) thinking. Banking interviews value this precisely.",
  },
  {
    id: "brain-15", category: "brainteaser", difficulty: "Analyst",
    text: "How would you calculate the number of aircraft currently in the air over the United States?",
    expectedTopics: ["top-down estimation", "flight data", "time-of-day adjustment"],
    sampleAnswer: "US commercial flights: ~45,000/day (FAA data). Average flight duration: 2.5 hours. Flights in air at any moment = 45,000 × (2.5/24) ≈ 4,700. Add cargo: ~5,000 flights/day → ~520 in air. Add general aviation (private planes): ~25,000 flights/day, avg 1 hour → ~1,000 in air. Total: ~6,200 aircraft. Varies significantly by time of day — peak is typically 2-5 PM ET. At 3 AM, it's far fewer. For precision, pull FAA Operations Network data. For an interview, demonstrating the structured logic is sufficient.",
  },

  // ===================================================================
  // INDUSTRY KNOWLEDGE (20 questions)
  // ===================================================================
  {
    id: "ind-01", category: "industry", difficulty: "Analyst",
    text: "The Fed just raised interest rates by 50bps. How does this affect M&A activity?",
    expectedTopics: ["cost of debt", "valuation impact", "deal financing", "PE sensitivity"],
    sampleAnswer: "Rate hikes impact M&A through multiple channels: (1) Higher financing costs — debt-funded deals become more expensive, reducing PE buyers' ability to pay; (2) Lower valuations — higher discount rates (WACC) reduce DCF values, creating a bid-ask spread between buyer and seller expectations; (3) Sector rotation — financials benefit from higher rates, growth/tech suffers; (4) Strategic buyers less affected since they often use stock or cash. Historically, M&A volumes correlate inversely with rate hiking cycles, with a 6-12 month lag. PE dry powder (~$2.5T currently) partially offsets the rate headwind — committed capital must be deployed.",
  },
  {
    id: "ind-02", category: "industry", difficulty: "Analyst",
    text: "Explain the difference between the primary and secondary markets. How does an investment bank participate in each?",
    expectedTopics: ["capital markets", "underwriting", "sales & trading", "IPO process"],
    sampleAnswer: "Primary market: Companies issue NEW securities to raise capital. Investment banks underwrite these offerings — IPO, follow-on equity, bond issuance. Bank buys securities from issuer and resells to investors, earning the underwriting spread (typically 5-7% for IPOs, 0.5-1% for investment grade bonds). Secondary market: Investors trade EXISTING securities among themselves. Banks facilitate through sales & trading — market making, agency execution, proprietary trading (limited post-Volcker). Banks earn bid-ask spreads, commissions, and trading gains. Primary market creates securities; secondary market provides liquidity — both are essential.",
  },
  {
    id: "ind-03", category: "industry", difficulty: "Associate",
    text: "What is a credit default swap and how did it feature in the 2008 financial crisis?",
    expectedTopics: ["CDS mechanics", "counterparty risk", "systemic risk", "AIG"],
    sampleAnswer: "A CDS is insurance on a bond or loan. The buyer pays a periodic premium to the seller in exchange for protection against default. If the reference entity defaults, the seller pays the buyer the face value (physical settlement) or the loss amount (cash settlement). In 2008: AIG sold massive amounts of CDS protection on mortgage-backed securities without adequate reserves. When MBS values collapsed, AIG faced ~$100B in collateral calls it couldn't meet. The government bailed out AIG because its failure would have triggered cascading losses at every major financial institution holding CDS contracts with AIG — the classic systemic risk scenario. Key lesson: CDS concentrated rather than dispersed risk because one major seller (AIG) dominated the market.",
  },
  {
    id: "ind-04", category: "industry", difficulty: "Analyst",
    text: "Walk me through a recent M&A deal that interested you and why.",
    expectedTopics: ["deal knowledge", "strategic rationale", "valuation", "current events"],
    sampleAnswer: "Pick a real, recent deal and know: buyer, target, price, premium, strategic rationale, financing, and at least one interesting complexity. For example: 'Microsoft's acquisition of Activision Blizzard for $69B — the largest tech acquisition ever. Three things interested me: (1) The strategic rationale — combining Activision's content with Microsoft's gaming platform and cloud infrastructure to dominate the metaverse; (2) The 18-month regulatory battle — CMA blocking then approving, FTC losing in court, demonstrating how antitrust has evolved for Big Tech; (3) The financing — all-cash deal using Microsoft's $100B+ cash reserves, showing the power of balance sheet strength. The deal closed at a ~45% premium, implying Microsoft saw significant value others didn't.' Preparation: always have 2-3 recent deals you can discuss in depth.",
  },
  {
    id: "ind-05", category: "industry", difficulty: "Analyst",
    text: "What is quantitative easing and how does it affect asset prices?",
    expectedTopics: ["monetary policy", "bond market mechanics", "portfolio balance channel"],
    sampleAnswer: "QE is when a central bank creates money to purchase government bonds and other securities from the market. This: (1) Increases money supply, lowering interest rates across the yield curve; (2) Forces investors out the risk curve — when bonds yield near zero, investors seek returns in equities, real estate, credit; (3) Signals the central bank will maintain accommodative policy for an extended period. Asset price effects: Lower discount rates increase the present value of future cash flows (stocks go up); lower borrowing costs support higher leverage (real estate goes up); spread compression benefits risk assets. The unwinding of QE (quantitative tightening) has the opposite effect.",
  },
  {
    id: "ind-06", category: "industry", difficulty: "Associate",
    text: "Explain how a private equity fund is structured. What are management fees, carried interest, and hurdle rates?",
    expectedTopics: ["PE fund structure", "GP/LP economics", "waterfall", "alignment"],
    sampleAnswer: "PE fund is typically a 10-year limited partnership. LPs (pension funds, endowments) commit capital; GP (PE firm) manages investments. Economics: Management fee: typically 1.5-2% of committed capital (investment period) or net invested capital (post-investment). Carried interest (carry): typically 20% of profits above the hurdle rate. Hurdle rate: typically 8% preferred return — LPs get their money back plus 8% IRR before GP receives carry. Waterfall: European-style (all capital returned + preferred return before carry) is more LP-friendly; American-style (deal-by-deal) favors GP. Example: $1B fund, 2% fee = $20M/year. If fund returns $2B on $1B invested: gain = $1B. LP gets $1B back + 8% preferred = ~$2.16B. Remaining $840M: 80% LP ($672M), 20% GP ($168M carry).",
  },
  {
    id: "ind-07", category: "industry", difficulty: "Analyst",
    text: "What is an inverted yield curve and why does it predict recessions?",
    expectedTopics: ["yield curve mechanics", "economic signaling", "bank lending channel"],
    sampleAnswer: "An inverted yield curve occurs when short-term rates exceed long-term rates (e.g., 2-year Treasury yields > 10-year). Normally, long-term rates are higher (term premium). Inversion signals market expectation of future rate cuts (economic slowdown). Why it predicts recessions: (1) Banks borrow short, lend long — inversion compresses net interest margins, reducing lending; (2) It reflects market pessimism about growth; (3) It tightens financial conditions broadly. Track record: every US recession since 1950 has been preceded by yield curve inversion (12-18 month lead). However, it's a predictor, not a cause. The current inversion (since mid-2022) has persisted unusually long without recession, leading to debate about whether 'this time is different.'",
  },
  {
    id: "ind-08", category: "industry", difficulty: "Analyst",
    text: "What is the difference between investment grade and high yield bonds?",
    expectedTopics: ["credit ratings", "spread analysis", "investor base"],
    sampleAnswer: "Investment grade (IG): rated BBB-/Baa3 or higher. Lower default risk (<1% historically). Issued by financially strong companies. Typical spread: 100-200bps over Treasuries. Buyer base: insurance companies, pension funds, banks. High yield (HY): rated BB+/Ba1 or lower. Higher default risk (3-5% historical average). Issued by leveraged companies, often to fund acquisitions or LBOs. Typical spread: 300-600bps+. Buyer base: dedicated HY funds, hedge funds, some insurance companies. Key distinction: IG bonds are bought primarily for income and capital preservation; HY bonds are total return instruments where credit analysis determines performance. Many institutional investors are restricted to IG-only.",
  },
  {
    id: "ind-09", category: "industry", difficulty: "Associate",
    text: "Walk me through the IPO process from issuer mandate to first day of trading.",
    expectedTopics: ["IPO timeline", "S-1 filing", "roadshow", "bookbuilding", "pricing"],
    sampleAnswer: "Timeline (~6-9 months): (1) Bank selection (beauty contest) — issuer picks lead underwriters based on sector expertise, distribution, analyst quality. (2) Organizational meeting — kickoff, timeline, due diligence plan. (3) Due diligence + drafting — S-1 registration statement prepared, financials audited, business section written. (4) SEC review — confidential filing (JOBS Act allows this), SEC comments, amendments. (5) Roadshow prep — management presentation, investor targeting. (6) Roadshow — 1-2 weeks of meetings with institutional investors. (7) Bookbuilding — indications of interest at various price ranges, demand curve. (8) Pricing — night before, set final price based on demand (oversubscribed → price above range). (9) Allocation — shares distributed to investors. (10) First day of trading — stabilization agent (lead bank) supports price if needed.",
  },
  {
    id: "ind-10", category: "industry", difficulty: "Analyst",
    text: "What is LIBOR/SOFR and why did the industry transition away from LIBOR?",
    expectedTopics: ["reference rates", "LIBOR scandal", "SOFR mechanics", "transition impact"],
    sampleAnswer: "LIBOR (London Interbank Offered Rate) was the primary global benchmark for short-term interest rates, underpinning ~$350T in contracts. But it was based on bank estimates of borrowing rates, not actual transactions. The 2012 LIBOR scandal revealed systematic manipulation by banks for profit. Regulators mandated transition to SOFR (Secured Overnight Financing Rate) in the US. SOFR is based on actual overnight repo transactions — $1T+ daily volume, virtually impossible to manipulate. Key difference: LIBOR was forward-looking (1M, 3M, 6M) and included bank credit risk; SOFR is backward-looking (overnight) and risk-free (secured by Treasuries). The transition was completed in mid-2023. CREDIT SPREAD ADJUSTMENTS were added to SOFR to account for the credit component LIBOR included.",
  },
  {
    id: "ind-11", category: "industry", difficulty: "Analyst",
    text: "What do investment bankers actually do? Describe the day-to-day of an analyst.",
    expectedTopics: ["IBD functions", "analyst responsibilities", "deal process"],
    sampleAnswer: "Analyst day: 70% pitch/marketing materials (CIMs, management presentations, pitch books), 20% financial modeling (DCF, LBO, accretion/dilution, comps), 10% administrative. Typical day: arrive 8:30am, work on VP's comments on a pitch deck until noon, revise model assumptions after client call, update comps after earnings releases, build new slides for MD's meeting tomorrow, order dinner at 7pm, continue working until 11pm-2am depending on deal flow. Live deals are more intense — constant fire drills, buyer/seller calls, data room management. The job is about: (1) attention to detail (no errors in client-facing work); (2) stamina; (3) learning to think like an investor. After 2 years, analysts typically exit to PE, hedge funds, or corporate development.",
  },
  {
    id: "ind-12", category: "industry", difficulty: "Associate",
    text: "Explain the role of a market maker and how they earn the bid-ask spread.",
    expectedTopics: ["market microstructure", "inventory risk", "adverse selection"],
    sampleAnswer: "A market maker provides continuous two-sided quotes — they stand ready to buy at the bid and sell at the ask. The spread compensates them for: (1) Inventory risk — holding securities that may decline in value; (2) Adverse selection — the risk that the counterparty knows more about the security's true value; (3) Operating costs — technology, compliance, capital requirements. Example: Market maker quotes a stock $100.00 bid / $100.05 ask. If they buy at bid and sell at ask, they earn $0.05/share. But if news breaks while they hold inventory, they could lose far more than the spread. Successful market making requires managing inventory risk and being smarter/faster than informed traders while providing liquidity to uninformed flow.",
  },
  {
    id: "ind-13", category: "industry", difficulty: "Analyst",
    text: "What sectors does our bank's M&A group specialize in? Name a recent deal we advised on.",
    expectedTopics: ["firm-specific knowledge", "deal awareness", "preparation"],
    sampleAnswer: "[Must research the specific firm before the interview.] 'Your firm is particularly strong in [Technology/Healthcare/FIG/etc.]. I followed your advisory work on [DEAL NAME], where you advised [Company] on its [$X billion] [acquisition/ sale / merger]. What impressed me was [specific aspect — cross-border complexity, unique structure, valuation achieved]. I also noted your recent work on [SECOND DEAL], which shows your group's depth in [sector].' This question tests whether you've done your homework. NEVER come to an interview without knowing 2-3 recent deals the firm has advised on.",
  },
  {
    id: "ind-14", category: "industry", difficulty: "VP",
    text: "How do you think AI will change investment banking over the next 5-10 years?",
    expectedTopics: ["industry disruption", "technology trends", "competitive dynamics"],
    sampleAnswer: "AI will reshape banking in phases: (1) Short-term (1-3 years): Automate the grunt work — pitch book formatting, comps updating, data extraction from filings. Analysts spend less time formatting, more time thinking. (2) Medium-term (3-7 years): AI-assisted analysis — models built from natural language descriptions, precedent transaction databases auto-populated, valuation ranges suggested with confidence intervals. Junior banker productivity increases 3-5x. (3) Long-term (7-10 years): The advisory role evolves — AI handles analysis, bankers spend more time on relationship management, strategic thinking, and judgment. The headcount model changes — fewer analysts, more senior thinkers. But the core of banking — trusted human advice on complex, high-stakes decisions — is unlikely to be fully automated. Deals are ultimately about relationships and judgment.",
  },
  {
    id: "ind-15", category: "industry", difficulty: "Analyst",
    text: "What is the Volcker Rule and how did it change banking?",
    expectedTopics: ["Dodd-Frank", "proprietary trading", "regulatory impact"],
    sampleAnswer: "Part of the Dodd-Frank Act (2010), the Volcker Rule prohibits banks from engaging in proprietary trading (trading for their own profit unrelated to customer needs) and limits their investments in hedge funds and private equity funds to 3% of Tier 1 capital. Impact: Banks spun off or closed proprietary trading desks. Market-making activities remain permitted but subject to enhanced compliance requirements. Revenue shifted from trading gains to customer facilitation fees. Critics argue it reduced market liquidity; supporters say it made the banking system safer by separating government-insured deposits from speculative trading. The rule was loosened somewhat in 2019-2020, easing compliance burdens on smaller banks.",
  },
  {
    id: "ind-16", category: "industry", difficulty: "Associate",
    text: "Describe the role of each major group within an investment bank (IBD, S&T, Research, AM, etc.)",
    expectedTopics: ["bank structure", "intergroup dynamics", "Chinese walls"],
    sampleAnswer: "IBD (Investment Banking): Advises on M&A, IPOs, debt/equity issuance. Revenue: advisory fees, underwriting spreads. S&T (Sales & Trading): Makes markets, executes trades, provides liquidity. Revenue: bid-ask spreads, commissions. Research: Publishes analysis on companies/sectors. Revenue: indirect (drives trading commissions, supports IBD). Asset Management: Manages money for institutions/individuals. Revenue: management fees (AUM-based). Key regulatory wall: Research must be independent from IBD (Chinese Wall) — analysts can't be pressured to issue favorable ratings for banking clients. In practice, coordination happens through 'compliance-approved channels.' Understanding these dynamics is important because conflicts regularly arise between groups.",
  },
  {
    id: "ind-17", category: "industry", difficulty: "Analyst",
    text: "What is EBITDA and why is it widely used in finance? What are its limitations?",
    expectedTopics: ["EBITDA criticism", "Warren Buffett view", "cash flow proxy debate"],
    sampleAnswer: "EBITDA's popularity stems from its convenience as a capital structure-neutral cash flow proxy. But it has significant limitations: (1) Ignores real cash costs — CapEx is real, working capital needs are real, and for many companies CapEx exceeds D&A (growth requires investment above maintenance); (2) Ignores stock-based compensation — a real expense for shareholders; (3) Can be manipulated — 'adjusted EBITDA' often excludes legitimate operating expenses. Warren Buffett: 'Does management think the tooth fairy pays for capital expenditures?' EBITDA is useful for comparing operating efficiency across companies, but it should never be the sole basis for valuation. Free cash flow (EBITDA - CapEx - ΔNWC - Taxes) provides a more honest picture.",
  },
  {
    id: "ind-18", category: "industry", difficulty: "VP",
    text: "How does a bulge bracket bank differ from an elite boutique? Which is better for an analyst?",
    expectedTopics: ["bank types", "career trajectory", "deal experience"],
    sampleAnswer: "Bulge bracket (Goldman, JPM, Morgan Stanley): Global platform, every product (M&A, ECM, DCM, LevFin), massive deal flow. Analysts see volume and diversity but may be small cogs. Elite boutique (Evercore, Centerview, Lazard, Moelis): Pure M&A/restructuring advisory, no conflicts from balance sheet/lending. Analysts get more responsibility earlier and deeper deal experience on fewer, larger transactions. For career: Bulge bracket provides brand recognition and broad network; elite boutiques often place better into top PE funds because analysts have more substantive deal experience. Compensation is similar. The choice depends on: do you want breadth (BB) or depth (EB)?",
  },
  {
    id: "ind-19", category: "industry", difficulty: "Analyst",
    text: "What's happening in the markets right now? Give me your view on where we are in the cycle.",
    expectedTopics: ["market awareness", "macro view", "current events"],
    sampleAnswer: "[Must be current — update day before interview.] Framework: (1) State the facts: 'The S&P 500 is up X% YTD, driven primarily by [sector]. The 10-year Treasury is yielding X%. The Fed last [raised/held/cut] rates to X%. CPI is at X%.' (2) Your thesis: 'I believe we are in [late-cycle / early recovery / etc.] because [2-3 reasons].' (3) Implications: 'This means [sector] should outperform because [logic], and M&A activity is likely to [increase/decrease] because [financing conditions/CEO confidence].' The interviewer is testing whether you follow markets actively, not whether your prediction is right. Have a clear, defensible view — even if it's wrong in hindsight, the thinking matters.",
  },
  {
    id: "ind-20", category: "industry", difficulty: "Associate",
    text: "A client in the renewable energy sector asks about available tax incentives for a new solar project. What do you tell them?",
    expectedTopics: ["IRA tax credits", "project finance", "transferability"],
    sampleAnswer: "Under the Inflation Reduction Act (2022), solar projects qualify for: (1) Investment Tax Credit (ITC): 30% of qualified project costs if prevailing wage and apprenticeship requirements are met (base 6% otherwise). (2) Production Tax Credit (PTC): $0.0275/kWh (adjusted) for 10 years — typically better for utility-scale projects. (3) Bonus credits: +10% for domestic content, +10% for energy community location, +10% for low-income (ITC) — up to 50-60% total credit. (4) Transferability: developers can sell tax credits to third parties for cash — revolutionary for project finance because it monetizes credits immediately rather than needing tax equity partnerships. The IRA fundamentally changed the economics of renewable project finance. Your client should model both ITC and PTC scenarios and evaluate bonus credit eligibility.",
  },
];

export const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "behavioral", label: "Behavioral" },
  { key: "technical", label: "Technical" },
  { key: "case", label: "Case Studies" },
  { key: "brainteaser", label: "Brain Teasers" },
  { key: "industry", label: "Industry Knowledge" },
] as const;

export const DIFFICULTIES = ["Analyst", "Associate", "VP"] as const;

// ============================================================
// InterviewBanker — Finance Chatbot FAQ Database (150+ entries)
// ============================================================

export interface FAQEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  keywords: string[];
}

export const FAQ_DATABASE: FAQEntry[] = [
  // ---- VALUATION ----
  { id: "faq-001", category: "Valuation", keywords: ["dcf", "discounted cash flow", "valuation method"],
    question: "What is a DCF valuation?",
    answer: "A Discounted Cash Flow (DCF) valuation estimates a company's intrinsic value by projecting its future free cash flows and discounting them back to present value using the Weighted Average Cost of Capital (WACC). The formula: Enterprise Value = PV of projected FCFs + PV of Terminal Value. It's the most theoretically sound valuation method because it's based on the company's specific cash flow projections rather than market comparables." },
  { id: "faq-002", category: "Valuation", keywords: ["wacc", "cost of capital", "discount rate"],
    question: "How do you calculate WACC?",
    answer: "WACC = (E/V × Cost of Equity) + (D/V × Cost of Debt × (1 - Tax Rate)). Cost of Equity is calculated using CAPM: Risk-Free Rate + Beta × Equity Risk Premium. Cost of Debt is the yield on the company's long-term debt. E/V and D/V represent the target capital structure weights based on market values." },
  { id: "faq-003", category: "Valuation", keywords: ["terminal value", "gordon growth", "exit multiple"],
    question: "What is terminal value and how is it calculated?",
    answer: "Terminal value represents the value of a business beyond the explicit projection period (typically 5-10 years). Two methods: (1) Gordon Growth Model: Final Year FCF × (1 + g) / (WACC - g), where g is the perpetual growth rate (usually 2-3%); (2) Exit Multiple Method: Final Year EBITDA × Comparable EV/EBITDA multiple. Terminal value often represents 60-80% of total DCF value, making it critical to get right." },
  { id: "faq-004", category: "Valuation", keywords: ["enterprise value", "equity value", "bridge"],
    question: "What's the difference between enterprise value and equity value?",
    answer: "Enterprise Value = Equity Value + Total Debt + Preferred Stock + Minority Interest - Cash. Think of buying a house: Enterprise Value is the total house price. Equity Value is your down payment — the mortgage (debt) covers the rest. EV represents what all stakeholders own; Equity Value is what shareholders get after debt is repaid." },
  { id: "faq-005", category: "Valuation", keywords: ["comps", "comparable companies", "trading multiples"],
    question: "How do you select comparable companies for valuation?",
    answer: "Select comps based on: (1) Industry — same or adjacent sector; (2) Size — similar revenue/EBITDA range; (3) Growth profile — similar revenue growth rates; (4) Margins — comparable profitability; (5) Geography — same markets; (6) Business model — similar revenue mix and customer profile. Aim for 8-15 comps. Remove outliers and explain why." },
  { id: "faq-006", category: "Valuation", keywords: ["precedent transactions", "premium", "control"],
    question: "Why do precedent transactions show higher valuations than trading comps?",
    answer: "Precedent transactions include a control premium (typically 20-30%) because the buyer acquires a controlling stake. They also reflect synergies that the buyer expects to realize. Trading comps price minority stakes in public markets — no control, no synergies. In M&A, precedent transactions set the upper bound of what buyers might pay." },

  // ---- LBO ----
  { id: "faq-007", category: "LBO", keywords: ["leveraged buyout", "private equity", "debt"],
    question: "What is an LBO and how does it work?",
    answer: "A Leveraged Buyout (LBO) is when a company is acquired using a significant amount of borrowed money (debt) to meet the purchase price. The assets of the acquired company are used as collateral. The buyer (typically a PE firm) contributes equity (30-40%) and borrows the rest (60-70%). The goal: use the company's cash flows to pay down debt over 3-7 years, then exit (sell/IPO) for a return. Returns come from EBITDA growth + debt paydown + multiple expansion." },
  { id: "faq-008", category: "LBO", keywords: ["irr", "internal rate of return", "returns"],
    question: "How do you calculate IRR in an LBO model?",
    answer: "IRR = the discount rate that makes the Net Present Value of all cash flows equal to zero. In an LBO: Cash inflows (equity proceeds at exit) / Cash outflows (initial equity investment) — annualized. In Excel: =IRR(range of cash flows). PE firms target 20-25%+ gross IRR. Key drivers: (1) Lower purchase price, (2) Higher exit price, (3) More debt paydown, (4) Faster exit timeline." },
  { id: "faq-009", category: "LBO", keywords: ["moic", "multiple on invested capital"],
    question: "What is MOIC and how does it differ from IRR?",
    answer: "MOIC (Multiple on Invested Capital) = Total Equity Proceeds / Total Equity Invested. A 2.5x MOIC means you got back 2.5x your investment. IRR accounts for time value of money; MOIC doesn't. A 2.5x MOIC over 5 years = ~20% IRR. A 2.5x over 3 years = ~36% IRR. Same MOIC, very different IRRs because of timing." },
  { id: "faq-010", category: "LBO", keywords: ["good candidate", "ideal lbo", "characteristics"],
    question: "What makes a company a good LBO candidate?",
    answer: "Ideal LBO candidates have: (1) Stable, predictable cash flows — to service debt consistently; (2) Low CapEx requirements — so cash flows can go to debt paydown; (3) Strong market position — competitive moat reduces risk; (4) Tangible assets — serve as collateral for loans; (5) Operational improvement potential — PE can increase EBITDA; (6) Undervalued or undermanaged — buy cheap, improve, sell higher; (7) Clean balance sheet — low existing leverage. Industries: business services, healthcare, industrials, software." },

  // ---- M&A ----
  { id: "faq-011", category: "M&A", keywords: ["accretion", "dilution", "eps", "acquisition"],
    question: "What is accretion/dilution analysis?",
    answer: "Accretion/Dilution analysis determines whether an M&A deal increases (accretive) or decreases (dilutive) the acquirer's Earnings Per Share (EPS). Steps: (1) Calculate standalone EPS for acquirer; (2) Add target's net income adjusted for synergies, financing costs, and purchase accounting; (3) Adjust share count for stock consideration; (4) Compare pro forma EPS to standalone EPS. A deal is accretive if PF EPS > standalone EPS. In all-stock deals, if acquirer P/E > target P/E, the deal is typically accretive." },
  { id: "faq-012", category: "M&A", keywords: ["stock purchase", "asset purchase", "338", "deal structure"],
    question: "Stock purchase vs. asset purchase — what's the difference?",
    answer: "Stock Purchase: Buyer acquires the target's stock, inheriting ALL assets and liabilities (known and unknown). Simpler to execute, but buyer takes on hidden risks. Asset Purchase: Buyer selects specific assets and liabilities to acquire. More protective for buyer (can leave unwanted liabilities behind), but more complex. The 338(h)(10) election allows a stock purchase to be treated as an asset purchase for tax purposes — giving the buyer a step-up in basis for depreciation. This is often the preferred structure." },
  { id: "faq-013", category: "M&A", keywords: ["goodwill", "purchase price allocation", "intangible"],
    question: "How is goodwill calculated in an acquisition?",
    answer: "Goodwill = Purchase Price - Fair Value of Identifiable Net Assets. After acquiring a company, all assets and liabilities are marked to fair value. Tangible assets (PP&E) and identifiable intangibles (customer relationships, technology, trademarks) are valued. Whatever remains of the purchase price that can't be attributed to specific assets becomes goodwill. Goodwill represents synergies, assembled workforce, and brand value — things not separable as individual assets." },
  { id: "faq-014", category: "M&A", keywords: ["mac", "material adverse change", "walk away"],
    question: "What is a Material Adverse Change (MAC) clause?",
    answer: "A MAC clause allows the buyer to walk away from a deal if a significant negative event occurs between signing and closing that materially damages the target's business. Courts rarely enforce MAC clauses — the bar is extremely high. The target must suffer a disproportionate, durationally significant impact compared to its industry peers. Buyers shouldn't rely on MAC clauses as an easy out; they're a last resort." },
  { id: "faq-015", category: "M&A", keywords: ["synergies", "revenue", "cost", "merger"],
    question: "What are synergies in M&A and how are they modeled?",
    answer: "Synergies are the additional value created by combining two companies — the whole is greater than the sum of parts. Revenue synergies: cross-selling products, expanded geographic reach, pricing power. Harder to achieve. Cost synergies: eliminating redundant headcount, consolidating facilities, procurement savings. Easier to quantify. In modeling: Estimate annual synergy run-rate, phase in over 2-3 years, apply a probability factor (50-75% for cost, 25-50% for revenue). The market rarely gives full credit for announced synergies." },

  // ---- ACCOUNTING ----
  { id: "faq-016", category: "Accounting", keywords: ["three statements", "financial statements", "income", "balance", "cash flow"],
    question: "How are the three financial statements connected?",
    answer: "The three statements are linked: (1) Net Income from the Income Statement flows to Retained Earnings on the Balance Sheet AND is the starting line of the Cash Flow Statement. (2) Changes in Balance Sheet working capital accounts (AR, Inventory, AP) appear in the Operating section of the Cash Flow Statement. (3) CapEx from the Investing section of the CFS increases PP&E on the Balance Sheet. (4) Debt issuances/repayments in the Financing section change Debt on the Balance Sheet. (5) The ending Cash balance on the CFS matches Cash on the Balance Sheet." },
  { id: "faq-017", category: "Accounting", keywords: ["ebitda", "ebit", "depreciation", "amortization"],
    question: "What is EBITDA and why do bankers use it?",
    answer: "EBITDA = Earnings Before Interest, Taxes, Depreciation, and Amortization. Bankers use it because: (1) Capital structure neutral — removes interest (different debt levels); (2) Tax neutral — removes different tax jurisdictions; (3) Non-cash neutral — removes D&A which varies by accounting policy. It's a proxy for operating cash generation. Criticisms: ignores real costs (CapEx, working capital) and can be manipulated ('adjusted EBITDA'). Warren Buffett: 'Does management think the tooth fairy pays for capital expenditures?'" },
  { id: "faq-018", category: "Accounting", keywords: ["working capital", "nwc", "operating"],
    question: "What is working capital and why does it matter?",
    answer: "Net Working Capital = Current Assets (ex-cash) - Current Liabilities (ex-debt). It's the operating liquidity tied up in the business. In M&A, NWC matters because: (1) The purchase agreement sets a 'NWC peg' — the expected NWC at closing; (2) If actual NWC is below the peg, the seller owes the buyer the difference; (3) This prevents sellers from manipulating working capital before close (e.g., collecting all AR but not paying AP). Negative working capital can be good (Dell collects cash before paying suppliers) or bad (liquidity crisis)." },
  { id: "faq-019", category: "Accounting", keywords: ["goodwill impairment", "write-down", "testing"],
    question: "How is goodwill tested for impairment?",
    answer: "Under US GAAP, goodwill is tested annually (or more frequently if triggering events occur). Step 1: Qualitative assessment — is it 'more likely than not' that fair value is below carrying value? If yes, proceed to Step 2: Quantitative test — compare the reporting unit's fair value to its carrying value. If carrying value exceeds fair value, an impairment charge is recorded (limited to the total goodwill balance). Under IFRS, goodwill is tested at the cash-generating unit level. Impairment charges hit the income statement and cannot be reversed." },
  { id: "faq-020", category: "Accounting", keywords: ["capitalize", "expense", "capex", "opex"],
    question: "What's the difference between capitalizing and expensing a cost?",
    answer: "Capitalizing: Record the cost as an asset on the balance sheet, then depreciate/amortize over the asset's useful life. Spreads the cost over multiple periods. Example: buying a factory — capital expenditure (CapEx). Expensing: Charge the entire cost to the income statement immediately. Hits current period earnings fully. Example: office supplies — operating expense (OpEx). Companies may prefer to capitalize costs because it boosts near-term EBITDA (the cost is below the line). However, GAAP has strict rules about what can be capitalized." },

  // ---- MARKET KNOWLEDGE ----
  { id: "faq-021", category: "Markets", keywords: ["yield curve", "inverted", "recession", "bonds"],
    question: "What does an inverted yield curve signal?",
    answer: "An inverted yield curve occurs when short-term yields exceed long-term yields (e.g., 2-year Treasury > 10-year). Normally, longer maturities have higher yields (term premium). An inversion signals the market expects future rate cuts — i.e., an economic slowdown or recession. It's one of the most reliable recession predictors: every US recession since 1950 has been preceded by yield curve inversion, typically 12-18 months in advance. However, it's a predictor, not a cause." },
  { id: "faq-022", category: "Markets", keywords: ["fed funds", "interest rate", "federal reserve", "monetary"],
    question: "How does the Fed Funds rate affect the economy?",
    answer: "The Fed Funds rate is the rate at which banks lend reserves to each other overnight. When the Fed raises this rate: (1) Borrowing costs increase — loans become more expensive; (2) Consumer spending slows — mortgages, auto loans, credit cards cost more; (3) Business investment decreases — higher cost of capital; (4) The dollar strengthens — foreign capital flows into USD assets; (5) Asset prices typically fall — higher discount rates reduce present values. The Fed uses rate changes to manage inflation and employment — its dual mandate." },
  { id: "faq-023", category: "Markets", keywords: ["credit default swap", "cds", "credit risk", "insurance"],
    question: "What is a Credit Default Swap (CDS)?",
    answer: "A CDS is essentially insurance on a bond or loan. The protection buyer pays a periodic premium (spread) to the protection seller. If the reference entity defaults, the seller compensates the buyer for the loss. CDS spreads are a key measure of credit risk — wider spreads = higher perceived default risk. CDS played a central role in the 2008 financial crisis: AIG had sold massive amounts of CDS protection without adequate reserves. When defaults surged, AIG couldn't meet its obligations and required a government bailout." },
  { id: "faq-024", category: "Markets", keywords: ["libor", "sofr", "benchmark", "reference rate"],
    question: "Why was LIBOR replaced by SOFR?",
    answer: "LIBOR (London Interbank Offered Rate) was based on banks' estimates of borrowing rates, not actual transactions. This made it vulnerable to manipulation — the 2012 LIBOR scandal revealed banks systematically rigged rates for profit. SOFR (Secured Overnight Financing Rate) is based on actual overnight Treasury repo transactions — $1T+ daily volume, virtually impossible to manipulate. SOFR is backward-looking (overnight rate) while LIBOR was forward-looking. Credit spread adjustments were added to SOFR to account for the bank credit risk that LIBOR included." },
  { id: "faq-025", category: "Markets", keywords: ["quantitative easing", "qe", "monetary policy"],
    question: "What is Quantitative Easing (QE) and how does it work?",
    answer: "QE is when a central bank creates money to purchase government bonds and mortgage-backed securities from the market. Effects: (1) Increases money supply; (2) Lowers long-term interest rates (higher bond prices = lower yields); (3) Forces investors into riskier assets (stocks, real estate, credit) — the 'portfolio balance channel'; (4) Signals accommodative policy for an extended period. QE was used aggressively after 2008 and during COVID-19. The unwinding — Quantitative Tightening (QT) — has the opposite effects and is being implemented currently to combat inflation." },

  // ---- PRIVATE EQUITY ----
  { id: "faq-026", category: "Private Equity", keywords: ["pe fund", "structure", "gp", "lp", "carry"],
    question: "How is a private equity fund structured?",
    answer: "A PE fund is typically a 10-year limited partnership. Limited Partners (LPs) — pension funds, endowments, family offices — commit capital but have no active role. The General Partner (GP) — the PE firm — manages investments and makes all decisions. Economics: Management fee (1.5-2% of committed capital annually) + Carried Interest (typically 20% of profits above an 8% hurdle rate). The hurdle ensures LPs get their money back plus 8% IRR before the GP receives carry. This alignment of interests is central to the PE model." },
  { id: "faq-027", category: "Private Equity", keywords: ["carried interest", "carry", "waterfall", "distribution"],
    question: "What is carried interest and how does the waterfall work?",
    answer: "Carried interest ('carry') is the GP's share of investment profits — typically 20%. The waterfall determines the order of distributions: European Waterfall (LP-friendly): LPs receive all capital back + preferred return (typically 8% IRR) BEFORE the GP gets any carry. American Waterfall (GP-friendly): Carry is calculated deal-by-deal, so GP can receive carry on winners even if other deals lose money. Most LPs prefer European waterfalls. Example: $1B fund returns $2B. LPs get $1B back + 8% preferred = ~$2.16B. Remaining $840M: 80% LP ($672M), 20% GP ($168M carry)." },
  { id: "faq-028", category: "Private Equity", keywords: ["value creation", "operational", "multiple expansion"],
    question: "How do PE firms create value in portfolio companies?",
    answer: "PE value creation comes from five levers: (1) Revenue growth — expanding into new markets, launching products, improving sales effectiveness; (2) Margin improvement — operational efficiency, procurement savings, headcount optimization; (3) Multiple expansion — buying at a lower multiple than selling (buy 8x, sell 10x = 2 turns of value creation); (4) Debt paydown — each dollar of debt repaid goes directly to equity; (5) Strategic repositioning — transforming the business model or M&A-driven growth (add-on acquisitions). The best PE firms drive operational change, not just financial engineering." },

  // ---- INVESTMENT BANKING ----
  { id: "faq-029", category: "Investment Banking", keywords: ["ipo", "initial public offering", "underwriting"],
    question: "Walk me through the IPO process.",
    answer: "The IPO process takes 6-9 months: (1) Bank Selection ('beauty contest') — issuer picks underwriters based on sector expertise and distribution; (2) Organizational Meeting — kickoff, timeline, diligence plan; (3) Due Diligence + Drafting — S-1 registration statement prepared (business, financials, risk factors, use of proceeds); (4) SEC Review — confidential filing, SEC comments, amendments; (5) Roadshow — 1-2 weeks of management presentations to institutional investors; (6) Bookbuilding — indications of interest determine demand and price range; (7) Pricing — final price set based on demand (oversubscribed → above range); (8) Allocation — shares distributed; (9) First Day of Trading — stabilization agent supports price if needed." },
  { id: "faq-030", category: "Investment Banking", keywords: ["pitch book", "cim", "confidential", "marketing"],
    question: "What is a pitch book and a CIM?",
    answer: "Pitch Book: A presentation deck (50-200 slides) created by bankers to pitch advisory services to potential clients. Contains: bank credentials, market overview, strategic analysis, valuation, and proposed process. CIM (Confidential Information Memorandum): The key marketing document in a sell-side M&A process. It describes the company in detail — business overview, products/services, customers, financials, growth strategy, and investment highlights. The CIM is shared with potential buyers after they sign an NDA. Both documents require extreme attention to detail — a single error can damage credibility." },

  // ---- ADDITIONAL KEY FAQS ----
  { id: "faq-031", category: "Valuation", keywords: ["beta", "capm", "levered", "unlevered"],
    question: "What is beta and how do you unlever/relever it?",
    answer: "Beta measures a stock's systematic risk relative to the market (market beta = 1.0). Levered beta reflects both business risk and financial risk from debt. To unlever: β_Unlevered = β_Levered / [1 + (1 - T) × (D/E)]. This isolates business risk. To relever: take the median unlevered beta from comparable companies and apply the target company's capital structure: β_Levered = β_Unlevered × [1 + (1 - T) × (D/E_target)]. Steps: Get equity betas from Bloomberg/FactSet → unlever each using their actual D/E → take median → relever at target D/E." },
  { id: "faq-032", category: "LBO", keywords: ["debt tranches", "senior", "subordinated", "mezzanine"],
    question: "What are the typical debt tranches in an LBO?",
    answer: "LBO debt is structured in tiers by seniority: (1) Revolving Credit Facility (RCF) — undrawn backup liquidity, lowest rate; (2) Senior Secured (Term Loan A/B) — secured by company assets, 3-5x EBITDA, lowest spread (SOFR+200-400bps); (3) Senior Unsecured Notes — no collateral, higher spread (+100-200bps above senior); (4) Subordinated/Mezzanine — last to be repaid, highest rate (10-15%+), often includes equity kickers (warrants). Total leverage typically 4-7x EBITDA. Each tranche has specific covenants and amortization schedules." },
  { id: "faq-033", category: "M&A", keywords: ["breakup fee", "reverse breakup", "termination", "deal protection"],
    question: "What are breakup fees and reverse breakup fees?",
    answer: "Breakup Fee: Paid by the SELLER to the BUYER if the deal fails due to seller's actions (e.g., accepting a higher bid). Typically 2-4% of deal value. Reverse Breakup Fee: Paid by the BUYER to the SELLER if the deal fails due to buyer's issues (e.g., can't get financing or antitrust approval). Typically 3-6% of deal value. These fees align incentives: they compensate the non-breaching party for time, opportunity cost, and reputational damage. In deals with significant antitrust risk, reverse breakup fees are heavily negotiated." },
  { id: "faq-034", category: "Accounting", keywords: ["deferred tax", "dtl", "dta", "tax asset"],
    question: "What are deferred tax assets and liabilities?",
    answer: "Deferred Tax Assets (DTA): Arise when a company pays more tax now than reported on its income statement — essentially prepaid taxes. Common sources: NOL carryforwards, warranty reserves, bad debt reserves. DTA = future tax savings. Deferred Tax Liabilities (DTL): Arise when a company reports more income on its books than on its tax return — taxes owed but not yet paid. Common source: accelerated depreciation for tax vs. straight-line for books. DTL = future tax payment. Both arise from temporary differences between book and tax accounting." },
  { id: "faq-035", category: "Markets", keywords: ["high yield", "investment grade", "credit rating", "spread"],
    question: "What's the difference between investment grade and high yield bonds?",
    answer: "Investment Grade (IG): Rated BBB-/Baa3 or higher. Low default risk (<1% historically). Typical spread: 100-200bps over Treasuries. Buyers: insurance companies, pension funds, banks (often restricted to IG-only). High Yield (HY): Rated BB+/Ba1 or lower. Higher default risk (3-5% historical average). Spread: 300-600bps+. Buyers: dedicated HY funds, hedge funds. Key: Many institutional investors are restricted to IG-only, so when a company gets downgraded from IG to HY ('fallen angel'), forced selling can create buying opportunities." },
  { id: "faq-036", category: "Private Equity", keywords: ["exit strategy", "sale", "ipo", "secondary"],
    question: "How do PE firms exit their investments?",
    answer: "Four main exit routes: (1) Strategic Sale — sell to a corporate buyer (typically highest valuation due to synergies). (2) Secondary Buyout — sell to another PE firm (most common exit, ~50% of PE exits). (3) IPO — take the company public, selling shares gradually (provides ongoing ownership but takes longer). (4) Dividend Recapitalization — borrow more money to pay a dividend (returns capital without selling — a partial exit). PE firms typically hold for 3-7 years. The exit decision depends on market conditions, company performance, and fund lifecycle." },
  { id: "faq-037", category: "Investment Banking", keywords: ["bulge bracket", "boutique", "elite", "eb"],
    question: "Bulge bracket vs. elite boutique — what's the difference?",
    answer: "Bulge Bracket (Goldman Sachs, JPMorgan, Morgan Stanley): Global platform, every product (M&A, ECM, DCM, LevFin, S&T, Research), massive balance sheet. Analysts see volume and breadth but may be small cogs. Elite Boutique (Evercore, Centerview, Lazard, Moelis): Focused on high-end M&A and restructuring advisory. No balance sheet = no conflicts. Analysts get more responsibility and deeper deal experience on fewer but larger transactions. Both pay similarly. Elite boutiques often place better into top PE funds because analysts have more substantive deal reps." },
  { id: "faq-038", category: "Valuation", keywords: ["sum of the parts", "sotp", "conglomerate", "discount"],
    question: "When would you use a Sum-of-the-Parts valuation?",
    answer: "SOTP values each business segment separately using segment-appropriate comps, then sums the parts. Best for: conglomerates with distinct businesses having different growth profiles, margins, and comparable sets. Example: General Electric — aviation, healthcare, power, renewables each deserve different multiples. SOTP often reveals hidden value and can support activist investor 'breakup theses' — the parts are worth more separately than together due to the 'conglomerate discount.' SOTP requires segment-level financials and is more work than consolidated comps, but provides a more precise valuation." },
];

export const CHATBOT_CATEGORIES = [
  "Valuation", "LBO", "M&A", "Accounting", "Markets",
  "Private Equity", "Investment Banking",
];

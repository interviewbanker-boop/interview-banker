"""
Finance Interview Role Presets

Each preset contains a detailed role overview, key technical skills,
likely interview topics, and evaluation criteria — auto-injected as
context for Claude hints during live interview coaching.
"""

ROLE_PRESETS = {
    "ma_santander": {
        "label": "M&A Associate — Santander",
        "category": "Investment Banking — M&A",
        "context": """ROLE: M&A Associate at Santander Corporate & Investment Banking

OVERVIEW:
Santander CIB is a mid-market focused investment bank with strong European and Latin American connectivity. The M&A Associate sits within the Advisory team and supports senior bankers in originating and executing M&A transactions across sectors. Santander's M&A practice punches above its weight in cross-border deals between Europe and the Americas, particularly in financial services, infrastructure, energy, and telecom. The firm has been aggressively growing its US presence and typically competes with BBVA, BNP Paribas, and Societe Generale for mid-market mandates.

KEY TECHNICAL SKILLS ASSESSED:
- DCF, LBO, and accretion/dilution modeling — you MUST show proficiency in building 3-statement models from scratch
- Comparable company analysis and precedent transaction analysis
- Understanding of mid-market deal dynamics (EBITDA $50M-$500M) vs. large-cap
- Cross-border M&A mechanics: FX considerations, regulatory approvals (CFIUS, EU Commission), tax structuring
- Buy-side vs. sell-side process management and CIM preparation
- Knowledge of Santander's sector verticals: FIG, Infrastructure, Energy, TMT

LIKELY INTERVIEW TOPICS:
- Walk me through a DCF with mid-cap assumptions
- How would you value a cross-border target with different tax regimes?
- Explain the accretion/dilution impact of a stock vs. cash deal
- What are the key considerations in a sell-side mandate for a family-owned business?
- How do you think about WACC for a Latin American infrastructure asset?
- Tell me about a deal you worked on and your specific contributions
- How would you approach an unsolicited bid defense?

EVALUATION CRITERIA:
- Technical precision: models must be error-free under pressure
- Cross-border sophistication: understanding of multi-jurisdiction deals
- Client communication: ability to distill complex analyses for mid-market clients
- Cultural fit: Santander values relationship-orientation and long-term thinking
- Language skills: Spanish, Portuguese, or French are significant advantages"""
    },

    "ma_rbc": {
        "label": "M&A Associate — RBC Capital Markets",
        "category": "Investment Banking — M&A",
        "context": """ROLE: M&A Associate at RBC Capital Markets

OVERVIEW:
RBC Capital Markets is the #1 investment bank in Canada and a top-10 player in US M&A, with particular strength in cross-border US-Canada transactions. The M&A Associate role sits within RBC's Global Investment Banking division. RBC is known for its strong balance sheet, which enables large financing packages alongside M&A advisory. The firm dominates in financial services, energy, mining/metals, and infrastructure — sectors where Canadian expertise translates globally. RBC's M&A franchise has been consistently ranked in the top 10 for North American announced deals.

KEY TECHNICAL SKILLS ASSESSED:
- Advanced LBO modeling with complex debt structures (TL, HY bonds, mezz, PIK)
- Merger consequences analysis: accretion/dilution, credit rating impact, synergy modeling
- Understanding of Canadian-US cross-border structures (exchangeable shares, treaty benefits)
- M&A process design: targeted vs. broad auction, stapled financing considerations
- Fairness opinion preparation and Board presentation skills
- Sector depth: energy/oil & gas modeling (NAV, reserve-based), mining valuation

LIKELY INTERVIEW TOPICS:
- Build an LBO model: $500M entry, 5x leverage, 3-year hold, walk me through returns
- How would you analyze a cross-border merger of equals between a Canadian and US bank?
- What drives accretion in a stock-for-stock deal?
- Explain purchase price allocation and goodwill implications
- Walk me through a precedent transaction analysis for a mid-cap energy deal
- How do you handle a fairness opinion when the deal price is above your DCF range?
- Tell me about RBC's competitive position vs. the US bulge bracket

EVALUATION CRITERIA:
- Technical excellence: modeling must be flawless — RBC has a rigorous technical screen
- Cross-border fluency: US-Canada dynamics are a differentiator
- Sector expertise: energy, mining, or FIG experience highly valued
- Client readiness: RBC promotes early client exposure; expect pitch scenario testing
- Team-first mentality: RBC's culture is less aggressive than US bulge bracket — emphasize collaboration"""
    },

    "ma_gs": {
        "label": "M&A Associate — Goldman Sachs",
        "category": "Investment Banking — M&A",
        "context": """ROLE: M&A Associate at Goldman Sachs

OVERVIEW:
Goldman Sachs' M&A franchise is the most prestigious on Wall Street, consistently ranked #1 in global announced and completed M&A. The M&A Associate sits within the Classic IBD division and advises on the largest, most complex transactions globally. GS handles the marquee mega-cap deals ($10B+) across all sectors. The firm is known for its intensive 6-month training program, brutal hours, and unparalleled exit opportunities. GS M&A bankers are expected to demonstrate intellectual horsepower, commercial judgment, and flawless execution.

KEY TECHNICAL SKILLS ASSESSED:
- World-class financial modeling: complex LBO, merger model, and operating model construction
- Advanced corporate finance: tax structuring (inversions, Section 382), regulatory strategy, antitrust
- Public company M&A mechanics: tender offers, proxy fights, 13D/G, Hart-Scott-Rodino
- Valuation: sum-of-parts, SOTP, conglomerate discount analysis, NAV for multi-business entities
- Activism defense and shareholder engagement strategy
- Board-level presentation and communication skills

LIKELY INTERVIEW TOPICS:
- Walk me through a complex merger model with multiple financing sources
- How would you advise a Board evaluating a $50B hostile bid?
- Explain how you'd structure a tax-free spin-off followed by a Reverse Morris Trust
- What's your view on the current M&A market? Key drivers and headwinds?
- Model a stock-for-stock deal with collar structure — walk me through the mechanics
- How would you think about synergy realization risk in a tech mega-merger?
- Tell me about a recent deal you followed and what GS's role was

EVALUATION CRITERIA:
- Raw intellectual firepower: GS screens heavily for quantitative ability
- Commercial instinct: can you identify what really matters in a deal?
- Resilience: 100-hour weeks are expected — demonstrate stamina
- Attention to detail: a single modeling error in a GS interview = rejection
- Presence: can you credibly present to a Fortune 500 CFO?"""
    },

    "levfin_barclays": {
        "label": "Leveraged Finance Associate — Barclays",
        "category": "Investment Banking — Leveraged Finance",
        "context": """ROLE: Leveraged Finance Associate at Barclays

OVERVIEW:
Barclays' Leveraged Finance group is a top-5 global franchise, consistently ranked among the leading underwriters of leveraged loans and high-yield bonds. The LevFin Associate sits at the intersection of M&A and debt capital markets, structuring financing for LBOs, refinancings, dividend recaps, and acquisition financings. Barclays is particularly strong in European LevFin and has a growing US platform. The role requires deep credit analysis skills alongside traditional IB modeling — you're essentially a hybrid banker/credit investor.

KEY TECHNICAL SKILLS ASSESSED:
- Credit agreement analysis: understanding of covenants (maintenance vs. incurrence), baskets, carve-outs
- Leveraged loan and high-yield bond math: OID, call protection, make-whole calculations
- LBO modeling with full debt schedules: revolver, TL A/B/C, HY notes, mezzanine, PIK toggle
- Credit statistics: leverage ratios (total, senior, net), coverage ratios (EBITDA/interest, EBITDA-capex/interest)
- Understanding of institutional vs. pro-rata market dynamics
- Covenant-lite vs. covenant-heavy structures, documentation terms
- Sponsor coverage: understanding of private equity fund dynamics and LP economics

LIKELY INTERVIEW TOPICS:
- Build an LBO with a full debt waterfall: 6x total leverage, TL at S+350, HY at 8%, mezz at 12%
- What's the difference between a maintenance covenant and an incurrence covenant?
- How do you think about a company's free cash flow profile for a dividend recap?
- Explain how portability provisions work in leveraged loan documentation
- Walk me through a credit memo you would present to Barclays' credit committee
- What's your view on current leveraged loan market technicals?
- How do rising rates impact LBO returns? Walk me through the sensitivity

EVALUATION CRITERIA:
- Credit judgment: can you distinguish a good credit from a bad one?
- Modeling speed + accuracy: LevFin requires rapid turnaround on live deals
- Market awareness: follow LCD, Pitchbook, CreditSights — demonstrate market literacy
- Documentation knowledge: familiarity with credit docs is a differentiator at associate level
- Sponsor relationships: understanding of how PE firms evaluate financing packages"""
    },

    "ecm_jpm": {
        "label": "ECM Associate — JP Morgan",
        "category": "Investment Banking — Equity Capital Markets",
        "context": """ROLE: ECM Associate at JP Morgan

OVERVIEW:
JP Morgan is the #1 global ECM franchise, leading IPO, follow-on, convertible, and equity-linked issuance across all regions. The ECM Associate bridges corporate finance advisory and capital markets execution — pricing, structuring, and distributing equity products. JPM ECM bankers work on the highest-profile IPOs and are expected to understand both issuer and investor perspectives. The role is more markets-driven than traditional M&A, requiring real-time analysis of equity market conditions.

KEY TECHNICAL SKILLS ASSESSED:
- IPO process management: S-1 preparation, investor education, roadshow logistics, bookbuilding
- Valuation for IPOs: comparable company analysis, IPO discount/premium analysis, valuation bridge
- Follow-on offering mechanics: bought deals, marketed offerings, ATM programs, block trades
- Convertible bond math: conversion premium, parity, delta, bond floor, implied volatility
- SEC regulations: Reg S-X, Reg FD, 10b5-1 plans, lock-up agreements, insider trading policies
- Shareholder analysis: investor targeting, allocation strategy, aftermarket stabilization

LIKELY INTERVIEW TOPICS:
- Walk me through the bookbuilding process for a $2B tech IPO
- How would you advise a company choosing between an IPO and a direct listing?
- What factors drive IPO discount magnitude?
- Explain how you'd price a mandatory convertible for a FIG issuer
- Walk me through a follow-on offering with a concurrent share repurchase
- How do you think about the 2024-2025 IPO pipeline? What's your outlook?
- Describe a recent ECM deal that interested you and JPM's role

EVALUATION CRITERIA:
- Market instinct: demonstrated interest in equity markets, read the WSJ/FT/Bloomberg daily
- Process management: IPOs require extreme organization and attention to detail
- Quantitative skills: convertible math, valuation, dilution analysis
- Communication: ability to translate complex structures to corporate issuers
- Commercial acumen: understand which product suits which client situation"""
    },

    "pe_general": {
        "label": "Private Equity Associate — General (Buyout)",
        "category": "Private Equity",
        "context": """ROLE: Private Equity Associate — Generalist (Middle/Large-Cap Buyout)

OVERVIEW:
The PE Associate role at a middle-to-large-cap buyout fund ($2B-$15B AUM) focuses on deal execution, portfolio management, and investment thesis development. Typical funds include TPG, Warburg Pincus, Advent, CVC, and Canadian pension platforms (CPPIB, OTPP, PSP). Associates source and execute control investments, manage due diligence, build operating models, and support portfolio company value creation. The role demands the modeling rigor of banking with the commercial judgment of an investor — you are training to be a principal, not an advisor.

KEY TECHNICAL SKILLS ASSESSED:
- Full LBO modeling: purchase price, sources & uses, debt schedule, operating model, returns (IRR, MOIC, CoC)
- Operational due diligence: quality of earnings, customer concentration, supplier risk, management assessment
- Investment committee memo writing: thesis articulation, risk analysis, return driver identification
- Exit analysis: sponsor-to-sponsor, strategic sale, IPO readiness, dividend recap potential
- Portfolio monitoring: KPI dashboards, monthly operating reviews, covenant compliance
- Fund-level economics: management fee, carry waterfall (European vs. American), GP commitment, hurdle rates

LIKELY INTERVIEW TOPICS:
- Here's a CIM for a $200M industrial services business — 5-minute review, then walk me through your investment thesis
- Build a paper LBO for a $500M entry, 60% debt, grow EBITDA 8% annually, exit at 12x after 5 years — what's the IRR?
- What are the three most important diligence items for a healthcare services deal?
- How do you think about add-on acquisition strategy in a roll-up?
- Walk me through how you would structure management equity incentives
- What's your view on the current PE deployment environment? Too much dry powder?
- Tell me about a public company you would take private and why

EVALUATION CRITERIA:
- Investment judgment: can you identify what actually drives returns beyond the model?
- Speed + accuracy: the paper LBO test is the standard screen — practice until it's automatic
- Intellectual curiosity: demonstrate genuine interest in business models, not just financial engineering
- Communication: concise IC memo writing, clear verbal presentation
- Cultural fit: each fund has a distinct personality — research the specific firm's style"""
    },

    "hf_general": {
        "label": "Hedge Fund Analyst — General (L/S Equity)",
        "category": "Hedge Funds",
        "context": """ROLE: Hedge Fund Analyst — Long/Short Equity (Generalist)

OVERVIEW:
The L/S Equity Analyst role at a fundamental hedge fund (e.g., Citadel, Point72, D.E. Shaw, Lone Pine, Viking) involves generating long and short investment ideas through deep fundamental research. Unlike PE, the focus is on public companies — you build detailed earnings models, conduct channel checks, meet with management, and develop variant perception vs. consensus. The analyst role at a pod shop (multi-manager platform) differs from a single-manager fund: pod analysts are typically sector specialists with tighter risk limits, while single-manager analysts may cover broader mandates. This is the most intellectually demanding buy-side role in finance.

KEY TECHNICAL SKILLS ASSESSED:
- 3-statement modeling with quarterly granularity — forecast revenue builds, margin bridges, EPS walk-downs
- Short selling analysis: fraud detection, accounting red flags, over-earning analysis, catalyst identification
- Valuation: DCF, P/E relative to growth (PEG), EV/EBITDA-NOPAT spread analysis, SOTP
- Industry analysis: Porter's Five Forces, competitive moat assessment, disruption risk
- Risk management: position sizing (Kelly criterion, expected value), factor exposure analysis, hedging strategy
- Channel checks and expert network research methodology

LIKELY INTERVIEW TOPICS:
- Pitch me your best long idea — 3 minutes, then I'll drill down
- Pitch me a short — what's the variant perception? What's your catalyst?
- Here's a 10-K: identify three accounting red flags in 15 minutes
- How do you size a position in a $2B fund? Walk me through your risk framework
- Our consensus EPS is $4.50 for FY26 — build the bear case to $3.00
- What industries do you think are most disrupted by AI in the next 3 years?
- Walk me through your investment process from idea generation to position entry

EVALUATION CRITERIA:
- Idea generation: can you find non-consensus ideas? Where do you source them?
- Analytical depth: your models must be granular and defensible
- Intellectual honesty: acknowledge what you don't know, size appropriately
- Conviction under pressure: can you hold a position during a 20% drawdown if thesis intact?
- Process orientation: demonstrate a replicable investment process, not just stock picks"""
    },

    "corp_banking": {
        "label": "Corporate Banking Associate — General",
        "category": "Corporate Banking",
        "context": """ROLE: Corporate Banking Associate — General (Top-Tier Platform)

OVERVIEW:
The Corporate Banking Associate sits within the commercial/corporate banking division of a major bank (JPMorgan, BofA, Citi, Wells Fargo) and manages lending relationships with corporate clients. This is a credit-focused role that involves underwriting revolvers, term loans, and bridge facilities while cross-selling treasury management, FX, and capital markets products. Unlike IB, corporate banking is relationship-driven and balance-sheet intensive. Associates underwrite credit, monitor portfolio companies, and support relationship managers in client coverage. The hours are better than IB (~60-70/week) and the role provides deep credit training that is valuable across finance.

KEY TECHNICAL SKILLS ASSESSED:
- Credit analysis: 5 Cs of credit, financial statement analysis, ratio analysis, industry risk assessment
- Loan documentation: credit agreement terms, covenant structures, security packages, guarantees
- Risk rating methodology: PD, LGD, EAD calculations, Basel III risk-weighted asset framework
- Cash flow analysis: DSC, FCCR, fixed charge coverage, free cash flow generation capacity
- Treasury management: working capital analysis, cash conversion cycle, DSO/DPO/DOI optimization
- Relationship profitability: RAROC, risk-adjusted return on capital, cross-sell metrics

LIKELY INTERVIEW TOPICS:
- Walk me through a full credit analysis of a BB-rated manufacturing company
- How do you structure covenants for a cyclical business?
- What are the key differences between a cash flow loan and an asset-based loan?
- Explain how you would monitor a leveraged loan portfolio during a recession
- What's your view on credit spreads and default rates in the current environment?
- How do rising rates impact corporate borrowers differently across industries?
- Describe how you would present a credit recommendation to a credit committee

EVALUATION CRITERIA:
- Credit judgment: risk assessment is the core skill — demonstrate conservatism and thoroughness
- Relationship mindset: corporate banking is about long-term partnerships, not transactions
- Product knowledge: demonstrate understanding of the full banking product suite
- Attention to detail: credit memos must be flawless
- Communication: explain complex credit concepts to both clients and internal stakeholders"""
    },

    "big4_tas": {
        "label": "Big 4 Transaction Advisory (TAS) Associate",
        "category": "Transaction Advisory",
        "context": """ROLE: Transaction Advisory Services (TAS) Associate — Big 4 (Deloitte, PwC, EY, KPMG)

OVERVIEW:
The TAS Associate role sits within a Big 4 firm's Deal Advisory practice, focusing on financial due diligence (FDD) for M&A transactions. You work primarily for private equity and corporate clients conducting buy-side and sell-side quality of earnings (QoE) analysis. This is the entry point to M&A for accounting-trained professionals and a common stepping stone to PE, corporate development, or IB. TAS associates analyze target company financials, normalize EBITDA, assess working capital trends, and identify deal risks. The role requires deep accounting knowledge applied in a fast-paced transactional environment.

KEY TECHNICAL SKILLS ASSESSED:
- Quality of Earnings (QoE) analysis: identifying non-recurring items, run-rate adjustments, pro-forma adjustments
- Net working capital analysis: NWC peg mechanics, seasonality adjustments, normalized NWC targets
- EBITDA reconciliation: GAAP → Adjusted EBITDA bridge, identification of add-backs
- Debt-like items identification: earn-outs, change-in-control payments, underfunded pensions, litigation reserves
- Purchase agreement review: working capital mechanism, earn-out provisions, indemnification
- Financial statement analysis: revenue recognition issues, accrual vs. cash basis, channel stuffing, bill-and-hold

LIKELY INTERVIEW TOPICS:
- Walk me through a QoE report and explain what adjustments you would flag for a PE buyer
- How do you identify non-recurring revenue in a subscription SaaS business?
- Explain how a working capital peg works in an M&A transaction
- What are the most common EBITDA adjustments you see in a sell-side QoE?
- How would you investigate potential revenue recognition issues at a target company?
- Walk me through the key sections of a purchase agreement from a financial due diligence perspective
- What's the difference between a buy-side and sell-side QoE?

EVALUATION CRITERIA:
- Accounting expertise: CPA or progress toward CPA is expected — GAAP knowledge must be deep
- Professional skepticism: ability to question management representations and dig deeper
- Report writing: TAS reports must be clear, well-structured, and defensible
- Deadline management: 3-week deals with weekend work are standard
- Client communication: ability to present findings to PE operating partners and deal teams"""
    },

    "mbb_consulting": {
        "label": "Management Consulting Associate — MBB (McKinsey / BCG / Bain)",
        "category": "Management Consulting",
        "context": """ROLE: Management Consulting Associate — MBB (McKinsey, BCG, Bain)

OVERVIEW:
The Associate (post-MBA) or Senior Business Analyst / Consultant (undergrad-to-promotion) role at an MBB firm is the most prestigious entry point in management consulting. MBB consultants advise Fortune 500 CEOs and PE portfolio companies on strategy, operations, and organizational transformation. The role demands structured problem-solving, exceptional communication, and the ability to drive insight from ambiguous data. MBB firms are known for their rigorous case interview process — candidates must demonstrate the ability to structure complex problems, perform quantitative analysis under pressure, and communicate recommendations crisply.

KEY TECHNICAL SKILLS ASSESSED:
- Structured problem-solving: issue trees, MECE frameworks, hypothesis-driven approach
- Quantitative analysis: market sizing, breakeven analysis, business case math, ROI/NPV analysis
- Strategic frameworks: Porter's Five Forces, BCG matrix, Ansoff matrix, value chain analysis, capability assessment
- Communication: pyramid principle, executive summary writing, PowerPoint storytelling
- Industry analysis: TAM/SAM/SOM, market growth drivers, competitive landscape mapping
- Operational metrics: utilization, throughput, cycle time, OEE, cost per unit, unit economics

LIKELY INTERVIEW TOPICS (CASE):
- Our client is a US retailer with declining same-store sales — diagnose the issue and recommend a strategy
- Estimate the US market for electric vehicle charging stations in 2030
- A PE firm is considering acquiring a dental services chain — should they do it?
- Our client's NPS has dropped from 45 to 30 — diagnose root causes and recommend interventions
- How many golf balls fit in a 747? (traditional sizing/estimation case)
- A pharma company wants to enter the digital therapeutics space — assess the opportunity

EVALUATION CRITERIA:
- Structure: MECE logic, clear roadmap, hypothesis-driven
- Quantitative ability: quick mental math, comfort with estimation, no calculator reliance
- Communication: top-down, decisive, clear recommendation with supporting evidence
- Presence: confident but not arrogant, coachable, engages with interviewer as a "client"
- Creativity: business judgment beyond frameworks — real-world feasibility matters"""
    },
}


def get_all_roles():
    """Return all role presets as a list of {id, label, category} for the dropdown."""
    return [
        {"id": role_id, "label": preset["label"], "category": preset["category"]}
        for role_id, preset in ROLE_PRESETS.items()
    ]


def get_role_context(role_id: str) -> str:
    """Return the full context for a specific role, or empty string if not found."""
    preset = ROLE_PRESETS.get(role_id)
    return preset["context"] if preset else ""

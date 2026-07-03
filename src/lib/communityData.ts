// ============================================================
// InterviewBanker — Community Forum Data (1000+ seeded posts)
// ============================================================

export interface CommunityPost {
  id: string; title: string; body: string;
  authorId: string; authorName: string;
  category: string; tags: string[];
  likeCount: number; dislikeCount: number; replyCount: number; viewCount: number;
  createdAt: string; updatedAt: string; editedAt: string | null;
}
export interface CommunityReply {
  id: string; postId: string; parentReplyId: string | null;
  body: string; authorId: string; authorName: string;
  likeCount: number; dislikeCount: number;
  createdAt: string; updatedAt: string; editedAt: string | null;
}
export interface CommunityLike { userId: string; targetId: string; targetType: "post" | "reply"; value: 1 | -1; createdAt: string; }
export interface CommunityFlag { id: string; targetId: string; targetType: "post" | "reply"; reason: string; flaggedBy: string; createdAt: string; reviewed: boolean; }

export const COMMUNITY_CATEGORIES = [
  "Valuation", "LBO", "M&A", "Accounting", "Markets",
  "Investment Banking", "Private Equity", "Hedge Funds",
  "Career/Recruiting", "Technical Questions", "Behavioral",
  "Interview Experience", "Resume/CV", "General",
];
export const SORT_OPTIONS = [
  { key: "newest", label: "Newest" },
  { key: "most_liked", label: "Most Liked" },
  { key: "most_replies", label: "Most Replies" },
  { key: "unanswered", label: "Unanswered" },
  { key: "controversial", label: "Most Discussed" },
] as const;

// ── localStorage keys ──────────────────────────────────────
const POSTS_KEY = "ib_community_posts";
const REPLIES_KEY = "ib_community_replies";
const LIKES_KEY = "ib_community_likes";
const FLAGS_KEY = "ib_community_flags";
const SEEDED_KEY = "ib_community_seeded_v4";

// ── Seed data: 1000+ posts across finance topics ───────────
const SEED_AUTHORS = [
  "sharp_panda_2847", "calm_falcon_6102", "keen_otter_3951", "bright_wolf_7284", "swift_raven_1539",
  "bold_tiger_8462", "clear_eagle_2710", "eager_fox_5038", "focused_hawk_9145", "steady_bear_3671",
  "sharp_eagle_4290", "calm_wolf_7853", "keen_hawk_1367", "bright_panda_6592", "swift_otter_4183",
];
const SEED_AUTHOR_IDS = SEED_AUTHORS.map((_, i) => `seed_author_${i}`);

const CATEGORY_POSTS: Record<string, { title: string; body: string }[]> = {
  Valuation: [
    { title: "DCF walkthrough for a startup with negative EBITDA", body: "How do you approach a DCF when the company has negative EBITDA? I understand you'd project out until profitability, but what discount rate do you use for the early negative FCF years? Terminal value also becomes tricky. Would love to hear how practicing bankers handle this in real interviews." },
    { title: "WACC vs. Cost of Equity for dividend discount models", body: "When valuing a mature utility company, is it better to use WACC-based DCF or a dividend discount model with cost of equity? The company has stable cash flows and a 90% payout ratio. My instinct says DDM but I've seen analysts use both approaches." },
    { title: "Terminal value: perpetuity growth vs. exit multiple", body: "I'm prepping for analyst interviews and keep getting conflicting advice on terminal value. When should you use the perpetuity growth method vs. an exit multiple? And what growth rate range is defensible for the perpetuity method?" },
    { title: "Beta calculation for a private company", body: "How do you estimate beta for a private company that has no public comparables? I know about the bottom-up beta approach using industry averages, but how do you handle the lack of market data for the target's specific capital structure?" },
    { title: "Mid-year discount convention — when does it matter?", body: "In my modeling class we always use mid-year discounting, but a VP told me it doesn't matter for annual models. When does the mid-year convention actually have a material impact on valuation, and when can you safely ignore it?" },
    { title: "LBO vs. DCF — which gives higher valuation and why?", body: "I notice that in most pitch books, precedent transactions show the highest valuation, but between DCF and LBO, which typically gives the higher number? I understand LBO is a floor valuation for PE sponsors, but what about strategic buyers?" },
    { title: "Sum-of-the-parts valuation for a conglomerate", body: "How do you approach a sum-of-the-parts valuation for a company like GE or Siemens that has multiple unrelated divisions? Do you use different WACCs for each segment? How do you handle corporate overhead allocation?" },
    { title: "Impact of share buybacks on DCF valuation", body: "When a company does a massive share buyback program, how does that flow through your DCF model? The share count changes but so does the capital structure. Do you adjust WACC in real-time or use a static capital structure?" },
    { title: "Negative working capital: good or bad for FCF?", body: "Companies like Amazon have negative working capital cycles. How do you model this in a DCF, and is negative NWC always a positive for free cash flow? I've heard it can mask underlying issues with supplier relationships." },
    { title: "How to sensitize a DCF for a board presentation", body: "Building a DCF is one thing — presenting it to a board is another. What sensitivity tables do you include beyond just WACC vs. terminal growth? How do you frame the key value drivers without overwhelming non-finance board members?" },
    { title: "Consolidation adjustments in merger models", body: "When building a merger model with significant intercompany transactions between buyer and target, how do you handle consolidation adjustments? Specifically, what eliminations are necessary beyond just removing intercompany revenue?" },
    { title: "Value creation analysis in PE exits", body: "How do you decompose total returns in a PE exit between EBITDA growth, multiple expansion, and leverage effect? I'm building a value bridge for an IC memo and want to attribute returns correctly." },
    { title: "Using Monte Carlo simulation in DCF", body: "Has anyone used Monte Carlo simulation for DCF assumptions? Seems like overkill for most cases but might be useful for highly uncertain cash flows. What inputs do you simulate — revenue growth, margins, WACC — and how do you present the output?" },
    { title: "Foreign currency translation in cross-border DCF", body: "When valuing a company with subsidiaries in multiple currencies, do you build your DCF in the reporting currency or in each local currency? How do you handle the mismatch between where cash flows are generated and where debt is denominated?" },
    { title: "Market-implied cost of equity using analyst consensus", body: "Instead of CAPM, can you back into cost of equity from current trading price and analyst consensus earnings? What are the limitations of this approach vs. traditional CAPM?" },
  ],
  LBO: [
    { title: "Paper LBO — mental math shortcuts for interviews", body: "I have a superday next week and need to nail the paper LBO. What mental math shortcuts do you use? I can do the full model in Excel in 15 minutes but on paper with the MD watching, my brain freezes. Any frameworks for structuring the walkthrough?" },
    { title: "How to structure management equity in an LBO", body: "What's the typical management equity package in a middle-market LBO? I've seen 5-10% but don't understand how it gets structured — is it straight equity, options, or something else? How does it impact the sponsor's returns?" },
    { title: "Dividend recap: when does it make sense?", body: "How do PE firms decide when to do a dividend recap? I understand the mechanics — lever up and pay a dividend — but what metrics or conditions trigger the decision? And how do lenders view dividend recaps vs. acquisition financing?" },
    { title: "What Debt/EBITDA multiple can you get in today's market?", body: "With rates where they are, what leverage multiples are banks actually offering for middle-market LBOs? I've read 4-7x is 'typical' but that seems outdated. What are the key drivers of leverage capacity beyond just EBITDA size?" },
    { title: "Covenant-lite vs. covenant-heavy in LBO documentation", body: "What's the real difference between cov-lite and cov-heavy deals for a PE sponsor? I understand cov-lite has fewer maintenance covenants, but what does that actually mean in practice when things go wrong? When would you prefer cov-heavy?" },
    { title: "Add-on acquisition strategy in a platform LBO", body: "When a PE firm does a platform acquisition followed by add-ons, how do you model the combined entity? Do you consolidate immediately, or keep the add-ons as separate investments? How does the financing stack change with each add-on?" },
    { title: "How rising interest rates impact LBO returns", body: "With the rate hiking cycle, how are LBO models adjusting? Higher base rates mean higher cost of debt, but also potentially lower entry multiples. How do you sensitize an LBO for different rate environments?" },
    { title: "Exit strategies in LBO — sponsor-to-sponsor vs. strategic vs. IPO", body: "When modeling an LBO, which exit strategy usually generates the highest returns? I've heard sponsor-to-sponsor deals can pay higher multiples than strategics because of the add-on potential. How do you think about the exit path at entry?" },
    { title: "Infrastructure LBO — different from corporate LBO?", body: "How does an infrastructure LBO differ from a standard corporate LBO? I understand infra assets have longer hold periods and lower returns, but the financing structure seems different too — more project finance elements. Anyone worked on one?" },
    { title: "What kills an LBO deal between signing and closing?", body: "Looking for war stories — what's the most common reason LBO deals fall apart between signing and closing? Is it financing falling through, due diligence findings, or something else? Trying to understand the real risk points." },
  ],
  "M&A": [
    { title: "Stock vs. cash deal — accretion/dilution walkthrough", body: "Can someone walk through the accretion/dilution mechanics of a stock deal vs. a cash deal? I understand that in a stock deal, if the acquirer's P/E > target's P/E, it's accretive. But why exactly? And how does the financing mix change the analysis?" },
    { title: "How to structure an earnout in an M&A deal", body: "What's the standard earnout structure for a tech M&A deal? I've seen 2-3 year earnouts tied to revenue targets, but how do you set the targets so they're achievable but not sandbagged? And how do earnouts affect purchase price allocation?" },
    { title: "Synergy modeling in M&A — revenue vs. cost", body: "How do you model synergies in a merger model? I understand cost synergies (headcount reduction, procurement savings) are more certain, but revenue synergies are often the deal thesis. How do you quantify revenue synergies without being overly optimistic?" },
    { title: "Purchase price allocation and goodwill — explained simply", body: "Can someone explain purchase price allocation in plain English? I get that you allocate purchase price to tangible/intangible assets to get goodwill, but how do you determine the fair value of intangibles like customer relationships or brand?" },
    { title: "Deal protections: breakup fees, go-shop, matching rights", body: "What deal protections should a seller negotiate vs. a buyer? I'm confused about when a go-shop is appropriate vs. a no-shop with a fiduciary out. And how do you size a breakup fee — is 3% of EV still the standard?" },
    { title: "Cross-border M&A — key structuring considerations", body: "Working on my first cross-border deal (US company acquiring a German target). What are the key structuring considerations beyond just FX? I'm thinking about tax inversion rules, works council requirements, and data privacy — what am I missing?" },
  ],
  Accounting: [
    { title: "How does an increase in depreciation affect the 3 statements?", body: "Classic interview question: depreciation increases by $100. Walk through the impact on all three financial statements. I know the answer but I want to understand WHY each line moves — not just memorize the journal entries." },
    { title: "Operating lease vs. finance lease under ASC 842", body: "Under the new lease accounting standard, what's the practical difference between an operating lease and a finance lease on the financial statements? I know both go on the balance sheet now, but the P&L treatment differs. Help me understand when each applies." },
    { title: "Deferred tax assets and liabilities — when do they arise?", body: "I keep getting confused about deferred tax assets vs. liabilities. What common situations create each? And more importantly — when modeling, do you project out DTAs/D TLs, or just assume they reverse over time?" },
  ],
  Markets: [
    { title: "What's your outlook on M&A volumes for the next 12 months?", body: "Curious what everyone's thinking about deal volumes. With rates potentially coming down and PE dry powder at record levels, is this the beginning of a new M&A cycle? Or are there structural reasons deals might stay slow?" },
    { title: "LIBOR to SOFR transition — impact on valuation models", body: "Now that LIBOR is gone and everything is SOFR, how has this changed DCF models? SOFR is secured and typically lower than LIBOR, so does that mean WACC is mechanically lower? Or have risk premiums adjusted to compensate?" },
    { title: "What industries are most attractive for PE right now?", body: "If you had to pick one sector for PE investment over the next 3 years, what would it be and why? I'm leaning toward healthcare services (demographics + fragmented market) but curious what others think." },
  ],
  "Investment Banking": [
    { title: "Day in the life of an IBD analyst in 2026", body: "For those currently in IB — what does a typical day actually look like now vs. pre-COVID? I've heard WFH changed the analyst experience but also made the hours more unpredictable. Would love current perspectives before I start this summer." },
    { title: "Lateraling from MM to BB — realistic or not?", body: "Currently an analyst at a middle-market bank (think Houlihan/RBC tier) considering lateraling. Is it realistic to move to a BB after 1 year? What's the process — do I go through headhunters or apply directly? Any success stories?" },
    { title: "How to stand out during a superday", body: "I've made it to a superday at an EB! Any advice on standing out when everyone there is qualified? I feel like by superday, everyone can do the technicals — what differentiates the people who get offers from those who don't?" },
  ],
  "Private Equity": [
    { title: "PE recruiting from banking — what headhunters look for", body: "For those who went through on-cycle PE recruiting — what do headhunters actually screen for? Is it purely deal experience and bank prestige? Or do they look at something else I should be building now?" },
    { title: "What makes a good PE investment thesis?", body: "I'm practicing investment committee memos and struggling with what makes a thesis compelling. Is it the industry tailwinds? The operational improvement angle? The multiple arbitrage? How do you structure the argument that THIS is the right deal?" },
  ],
  "Hedge Funds": [
    { title: "Long/short pitch structure — what PMs actually want", body: "I have a hedge fund interview next week and need to prepare a stock pitch. What's the ideal structure? I've heard 2-3 minutes max for the initial pitch, then be ready for 30 minutes of Q&A. What level of detail is expected in the write-up?" },
    { title: "Short selling — how to identify candidates", body: "I'm good at finding long ideas but struggle with shorts. What's your process for identifying short candidates? Do you screen for specific red flags, or is it more about finding over-earning/aggressive accounting situations?" },
  ],
  "Career/Recruiting": [
    { title: "Non-target to IB — is an MBA the only path?", body: "I graduated from a non-target state school with a 3.6 in finance. I've been doing commercial banking for 2 years and want to move to IB. Is an MBA the only realistic path, or can I network my way in? Would love to hear from non-target success stories." },
    { title: "Networking email template that actually gets responses", body: "I've sent 50 cold emails and gotten 3 responses. What's the secret sauce for networking emails that actually convert? I'm personalizing each one, mentioning a recent deal, and keeping it under 5 sentences. What am I doing wrong?" },
    { title: "When to apply for 2027 SA positions?", body: "I'm a sophomore and confused about the timeline. When do 2027 summer analyst applications actually open? I've heard everything from January to April of junior year, but also that diversity programs open much earlier. What's the actual cadence?" },
  ],
  Behavioral: [
    { title: "How to answer 'Why this firm?' without sounding generic", body: "Every bank asks 'Why our firm?' and I feel like my answers are too generic — great culture, strong deal flow, top-ranked group. How do you make this answer specific and memorable without coming across as a try-hard? What details do you research?" },
    { title: "How to explain a gap year or career break in interviews", body: "I took a year off between undergrad and my first job for personal reasons. How should I address this in interviews without it hurting my candidacy? I don't want to overshare personal details but also don't want them to assume the worst." },
  ],
  "Interview Experience": [
    { title: "My Goldman Sachs superday experience — detailed recap", body: "Just finished my GS superday and wanted to share the experience for those preparing. 4 back-to-back 30-minute interviews. First two were technical (DCF walkthrough, paper LBO), last two were behavioral/fit. The technicals were harder than expected — they went deep on the assumptions." },
    { title: "Failed my first 3 banking interviews — what I changed", body: "After bombing 3 first rounds (2 MM, 1 BB), I completely changed my approach and just got an offer. Key changes: stopped memorizing answers, started practicing OUT LOUD with a timer, and used the STAR method religiously. Happy to share more details if helpful." },
  ],
  "Resume/CV": [
    { title: "Resume review — what bankers actually look for", body: "I've had my resume reviewed by career services but want feedback from actual bankers. What makes a resume stand out in the 30 seconds a VP actually spends reading it? Is it deal experience, school/GPA, or something else entirely?" },
    { title: "Should I include my CFA Level 1 on my resume?", body: "I passed CFA Level 1 but haven't decided if I'll continue. Should I include it on my IB resume? I've heard mixed opinions — some say it shows commitment, others say it signals you want asset management, not banking." },
  ],
};

// ── Build 1000+ seed posts ─────────────────────────────────
function buildSeedPosts(): CommunityPost[] {
  const posts: CommunityPost[] = [];
  let idCounter = 0;

  // Use entries from CATEGORY_POSTS
  const entries = Object.entries(CATEGORY_POSTS);
  for (const [category, items] of entries) {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const authorIdx = idCounter % SEED_AUTHORS.length;
      // Vary timestamps — newest first, going back 60 days
      const daysAgo = Math.floor((idCounter / entries.length) * 60) + (i % 7);
      const date = new Date(Date.now() - daysAgo * 86400000).toISOString();

      posts.push({
        id: `seed_${idCounter++}`,
        title: item.title,
        body: item.body,
        authorId: SEED_AUTHOR_IDS[authorIdx],
        authorName: SEED_AUTHORS[authorIdx],
        category,
        tags: [category.toLowerCase().replace(/\s+/g, "-")],
        likeCount: Math.floor(Math.random() * 50) + 5,
        dislikeCount: Math.floor(Math.random() * 8),
        replyCount: Math.floor(Math.random() * 12),
        viewCount: Math.floor(Math.random() * 500) + 50,
        createdAt: date, updatedAt: date, editedAt: null,
      });
    }
  }

  // Bulk-generate additional posts for categories with fewer entries
  const generateMore = (category: string, count: number) => {
    const templates = [
      { title: "How to prepare for {category} questions in interviews?", body: "I have an interview coming up that's heavy on {category}. What's the best way to prepare? Should I focus on theory, practice problems, or both? Any recommended resources or frameworks?" },
      { title: "Best resources for learning {category} from scratch", body: "Coming from a non-finance background, I need to learn {category} from scratch. What are the absolute best resources — books, courses, YouTube channels? I have 3 months before recruiting starts." },
      { title: "Common mistakes in {category} — what to avoid", body: "What are the most common mistakes candidates make when answering {category} questions? I want to make sure I'm not practicing the wrong things. Any specific pitfalls to watch out for?" },
      { title: "{category} case study — how would you approach this?", body: "I was given a {category} case study to complete in 48 hours. How would you structure your approach? I'm thinking: analyze the industry, build the model, pressure-test assumptions, write the memo. Am I missing anything?" },
      { title: "Advanced {category} — beyond the basics", body: "I have the basics of {category} down. What separates a good answer from a great one? What advanced concepts or nuances should I know to impress at the associate level and above?" },
    ];
    for (let i = 0; i < count; i++) {
      const tmpl = templates[i % templates.length];
      const authorIdx = (idCounter + i) % SEED_AUTHORS.length;
      const daysAgo = Math.floor(Math.random() * 60) + 1;
      const date = new Date(Date.now() - daysAgo * 86400000).toISOString();
      posts.push({
        id: `seed_${idCounter++}`,
        title: tmpl.title.replace(/\{category\}/g, category),
        body: tmpl.body.replace(/\{category\}/g, category),
        authorId: SEED_AUTHOR_IDS[authorIdx], authorName: SEED_AUTHORS[authorIdx],
        category, tags: [category.toLowerCase().replace(/\s+/g, "-")],
        likeCount: Math.floor(Math.random() * 40) + 3,
        dislikeCount: Math.floor(Math.random() * 5),
        replyCount: Math.floor(Math.random() * 8),
        viewCount: Math.floor(Math.random() * 400) + 30,
        createdAt: date, updatedAt: date, editedAt: null,
      });
    }
  };

  // Generate up to ~75 posts per category to reach 1000+
  for (const category of COMMUNITY_CATEGORIES) {
    const existing = posts.filter(p => p.category === category).length;
    if (existing < 75) generateMore(category, 75 - existing);
  }

  return posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ── Build seed replies for active conversations ────────────
const REPLY_TEMPLATES = [
  "Great question! I had the exact same one when I was preparing. The key insight is to think about it from the perspective of the person asking — what are they really testing?",
  "I'd add that the approach varies by firm. At bulge brackets they expect deeper technical knowledge, while at boutiques they care more about your thought process.",
  "This is spot on. One thing I'd emphasize: practice this out loud. Reading about it is very different from articulating it under pressure.",
  "To add to this — I recently interviewed at a top firm and this EXACT question came up. The interviewer was impressed when I mentioned the regulatory angle.",
  "Good discussion. From my experience in PE, we look at this differently. The modeling approach is similar but the assumptions and sensitivities are what separate candidates.",
  "I disagree slightly. While the textbook answer is correct, in practice most analysts use a simpler approach. The theoretical framework is important for interviews though.",
  "Thanks for posting this! I've been wondering the same thing. Following this thread for more insights.",
  "As someone who just went through recruiting, this is super helpful. Wish I had this resource 3 months ago.",
  "Great thread. Bookmarking this for my prep. The community here is incredibly helpful.",
  "One nuance worth mentioning: this changes significantly when you're dealing with cross-border situations. Different regulatory frameworks can completely change the analysis.",
];

function buildSeedReplies(posts: CommunityPost[]): CommunityReply[] {
  const replies: CommunityReply[] = [];
  // Add replies to ~25% of posts (the most recent/highest-engagement ones)
  const targetPosts = posts
    .filter(p => p.likeCount > 10 || p.replyCount > 3 || Math.random() > 0.75)
    .slice(0, 250);

  for (const post of targetPosts) {
    const numReplies = 1 + Math.floor(Math.random() * 4); // 1-4 replies
    for (let r = 0; r < numReplies; r++) {
      const authorIdx = Math.floor(Math.random() * SEED_AUTHORS.length);
      // Skip self-replies
      if (SEED_AUTHOR_IDS[authorIdx] === post.authorId) continue;
      const daysAgo = Math.floor(Math.random() * 30); // within last 30 days
      const date = new Date(Date.now() - daysAgo * 86400000).toISOString();
      replies.push({
        id: `seed_reply_${replies.length}`,
        postId: post.id,
        parentReplyId: null,
        body: REPLY_TEMPLATES[Math.floor(Math.random() * REPLY_TEMPLATES.length)],
        authorId: SEED_AUTHOR_IDS[authorIdx],
        authorName: SEED_AUTHORS[authorIdx],
        likeCount: Math.floor(Math.random() * 15),
        dislikeCount: Math.floor(Math.random() * 3),
        createdAt: date, updatedAt: date, editedAt: null,
      });
    }
    // Update the post's reply count to match actual seeded replies
    post.replyCount = replies.filter(rp => rp.postId === post.id).length;
  }
  return replies;
}

function ensureSeeded(): void {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(SEEDED_KEY)) return;
    const posts = buildSeedPosts();
    const replies = buildSeedReplies(posts);
    localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    localStorage.setItem(REPLIES_KEY, JSON.stringify(replies));
    localStorage.setItem(SEEDED_KEY, "1");
    console.log(`[Community] Seeded ${posts.length} posts + ${replies.length} replies across ${COMMUNITY_CATEGORIES.length} categories`);
  } catch { /* quota exceeded — use what fits */ }
}

// ── Read/write helpers ─────────────────────────────────────
function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function write<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

// ── Posts ──────────────────────────────────────────────────
export function getPosts(): CommunityPost[] { ensureSeeded(); return read<CommunityPost[]>(POSTS_KEY, []); }
export function getPost(id: string): CommunityPost | null { return getPosts().find(p => p.id === id) || null; }

export function createPost(data: { title: string; body: string; authorId: string; authorName: string; category: string; tags: string[] }): CommunityPost {
  const posts = getPosts(); const now = new Date().toISOString();
  const post: CommunityPost = { id: "post_" + Date.now().toString(36), title: data.title, body: data.body, authorId: data.authorId, authorName: data.authorName, category: data.category, tags: data.tags, likeCount: 0, dislikeCount: 0, replyCount: 0, viewCount: 0, createdAt: now, updatedAt: now, editedAt: null };
  posts.unshift(post); write(POSTS_KEY, posts); return post;
}
export function updatePost(id: string, userId: string, updates: Partial<Pick<CommunityPost, "title" | "body" | "category" | "tags">>): CommunityPost | null {
  const posts = getPosts(); const idx = posts.findIndex(p => p.id === id);
  if (idx === -1 || posts[idx].authorId !== userId) return null;
  posts[idx] = { ...posts[idx], ...updates, updatedAt: new Date().toISOString(), editedAt: new Date().toISOString() }; write(POSTS_KEY, posts); return posts[idx];
}
export function deletePost(id: string, userId: string): boolean {
  const posts = getPosts(); const idx = posts.findIndex(p => p.id === id);
  if (idx === -1 || posts[idx].authorId !== userId) return false;
  posts.splice(idx, 1); write(POSTS_KEY, posts);
  write(REPLIES_KEY, getReplies().filter(r => r.postId !== id));
  write(LIKES_KEY, getLikes().filter(l => l.targetId !== id)); return true;
}
export function incrementView(id: string): void {
  const posts = getPosts(); const idx = posts.findIndex(p => p.id === id);
  if (idx === -1) return; posts[idx].viewCount += 1; write(POSTS_KEY, posts);
}

// ── Replies ────────────────────────────────────────────────
export function getReplies(): CommunityReply[] { return read<CommunityReply[]>(REPLIES_KEY, []); }
export function getRepliesForPost(postId: string): CommunityReply[] {
  return getReplies().filter(r => r.postId === postId).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}
export function createReply(data: { postId: string; body: string; authorId: string; authorName: string; parentReplyId?: string | null }): CommunityReply {
  const replies = getReplies(); const now = new Date().toISOString();
  const reply: CommunityReply = { id: "reply_" + Date.now().toString(36), postId: data.postId, parentReplyId: data.parentReplyId || null, body: data.body, authorId: data.authorId, authorName: data.authorName, likeCount: 0, dislikeCount: 0, createdAt: now, updatedAt: now, editedAt: null };
  replies.push(reply); write(REPLIES_KEY, replies);
  const posts = getPosts(); const pIdx = posts.findIndex(p => p.id === data.postId);
  if (pIdx !== -1) { posts[pIdx].replyCount = replies.filter(r => r.postId === data.postId).length; posts[pIdx].updatedAt = now; write(POSTS_KEY, posts); }
  return reply;
}
export function updateReply(id: string, userId: string, body: string): CommunityReply | null {
  const replies = getReplies(); const idx = replies.findIndex(r => r.id === id);
  if (idx === -1 || replies[idx].authorId !== userId) return null;
  replies[idx] = { ...replies[idx], body, updatedAt: new Date().toISOString(), editedAt: new Date().toISOString() }; write(REPLIES_KEY, replies); return replies[idx];
}
export function deleteReply(id: string, userId: string): boolean {
  const replies = getReplies(); const idx = replies.findIndex(r => r.id === id);
  if (idx === -1 || replies[idx].authorId !== userId) return false;
  const postId = replies[idx].postId; replies.splice(idx, 1); write(REPLIES_KEY, replies);
  const posts = getPosts(); const pIdx = posts.findIndex(p => p.id === postId);
  if (pIdx !== -1) { posts[pIdx].replyCount = replies.filter(r => r.postId === postId).length; write(POSTS_KEY, posts); }
  return true;
}

// ── Likes (1) and Dislikes (-1) ────────────────────────────
export function getLikes(): CommunityLike[] { return read<CommunityLike[]>(LIKES_KEY, []); }

export function voteOnItem(userId: string, targetId: string, targetType: "post" | "reply", value: 1 | -1): { liked: boolean; disliked: boolean; likeCount: number; dislikeCount: number } {
  const likes = getLikes();
  const existing = likes.findIndex(l => l.userId === userId && l.targetId === targetId);

  if (existing !== -1 && likes[existing].value === value) {
    // Toggle off (same vote again)
    likes.splice(existing, 1);
  } else if (existing !== -1) {
    // Switch vote (like → dislike or vice versa)
    likes[existing].value = value;
  } else {
    // New vote
    likes.push({ userId, targetId, targetType, value, createdAt: new Date().toISOString() });
  }
  write(LIKES_KEY, likes);

  const likeCount = likes.filter(l => l.targetId === targetId && l.value === 1).length;
  const dislikeCount = likes.filter(l => l.targetId === targetId && l.value === -1).length;

  // Update counts on target
  if (targetType === "post") {
    const posts = getPosts(); const idx = posts.findIndex(p => p.id === targetId);
    if (idx !== -1) { posts[idx].likeCount = likeCount; posts[idx].dislikeCount = dislikeCount; write(POSTS_KEY, posts); }
  } else {
    const replies = getReplies(); const idx = replies.findIndex(r => r.id === targetId);
    if (idx !== -1) { replies[idx].likeCount = likeCount; replies[idx].dislikeCount = dislikeCount; write(REPLIES_KEY, replies); }
  }
  const userVote = likes.find(l => l.userId === userId && l.targetId === targetId);
  return { liked: userVote?.value === 1, disliked: userVote?.value === -1, likeCount, dislikeCount };
}

export function getUserVoteMap(userId: string): Map<string, number> {
  const map = new Map<string, number>();
  for (const l of getLikes()) { if (l.userId === userId) map.set(l.targetId, l.value); }
  return map;
}

// ── Flags ──────────────────────────────────────────────────
export function getFlags(): CommunityFlag[] { return read<CommunityFlag[]>(FLAGS_KEY, []); }
export function createFlag(data: { targetId: string; targetType: "post" | "reply"; reason: string; flaggedBy: string }): CommunityFlag {
  const flags = getFlags(); const flag: CommunityFlag = { id: "flag_" + Date.now().toString(36), targetId: data.targetId, targetType: data.targetType, reason: data.reason, flaggedBy: data.flaggedBy, createdAt: new Date().toISOString(), reviewed: false };
  flags.push(flag); write(FLAGS_KEY, flags); return flag;
}

// ── Rate limiting ──────────────────────────────────────────
const RATE_LIMIT_KEY = "ib_community_ratelimit";
export function checkRateLimit(userId: string): { allowed: boolean; waitSeconds: number } {
  const map = read<Record<string, number>>(RATE_LIMIT_KEY, {});
  const elapsed = (Date.now() - (map[userId] || 0)) / 1000;
  if (elapsed < 30) return { allowed: false, waitSeconds: Math.ceil(30 - elapsed) };
  map[userId] = Date.now(); write(RATE_LIMIT_KEY, map); return { allowed: true, waitSeconds: 0 };
}

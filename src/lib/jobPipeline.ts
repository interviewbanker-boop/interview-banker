// ============================================================
// InterviewBanker — Automated Job Ingestion Pipeline
// ============================================================
// Sources with PUBLIC JSON APIs:
//   ✅ Lever        — api.lever.co/v0/postings/{company}?mode=json
//   ✅ Greenhouse   — HTML scrape (embedded JSON in <script> tags)
//   ✅ SmartRecruiters — api.smartrecruiters.com/v1/companies/{id}/postings
//
// Sources WITHOUT public APIs (excluded):
//   ❌ Workday      — per-tenant proprietary API, no standard endpoint
//   ❌ LinkedIn     — ToS prohibits scraping; Jobs API requires partnership
//   ❌ Indeed       — ToS prohibits scraping; XML feed deprecated
//   ❌ Glassdoor    — ToS prohibits scraping; no public API
//   ❌ iCIMS        — no public API; each client has custom career site
// ============================================================

export interface JobListing {
  id: string;
  company: string;
  title: string;
  city: string;
  fullLocation: string;
  level: string;
  description: string;
  applyUrl: string;
  source: string;           // e.g. "lever:point72", "greenhouse:citadel"
  datePosted: string;
  lastVerifiedAt: string;
  status: "active" | "stale" | "archived";
  industry: string;
  region: string;
}

export type ATSType = "lever" | "greenhouse" | "smartrecruiters" | "workday-unsupported";

export interface ATSSource {
  name: string;
  type: ATSType;
  /** For Lever: company slug. For Greenhouse: board name. For SmartRecruiters: company ID. */
  feedKey: string;
  company: string;
  industry: string;
  region: string;
  enabled: boolean;
}

// ============================================================
// Config-Driven Source List
// Add new employers by appending here — no code changes needed.
// ============================================================
export const ATS_SOURCES: ATSSource[] = [
  // ---- Lever (reliable public JSON API) ----
  // Investment Banks & Advisory
  { name: "Rothschild & Co", type: "lever", feedKey: "rothschildandco", company: "Rothschild & Co", industry: "Investment Banking", region: "Europe", enabled: true },
  { name: "Lazard (Lever)", type: "lever", feedKey: "lazard", company: "Lazard", industry: "Investment Banking", region: "North America", enabled: true },
  { name: "Moelis & Co", type: "lever", feedKey: "moelis", company: "Moelis & Co", industry: "Investment Banking", region: "North America", enabled: true },
  { name: "PJT Partners", type: "lever", feedKey: "pjtpartners", company: "PJT Partners", industry: "Investment Banking", region: "North America", enabled: true },

  // Hedge Funds & Asset Management
  { name: "Point72", type: "lever", feedKey: "point72", company: "Point72", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Bridgewater (Lever)", type: "lever", feedKey: "bridgewater", company: "Bridgewater", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "AQR Capital", type: "lever", feedKey: "aqr", company: "AQR Capital", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Maverick Capital", type: "lever", feedKey: "maverick", company: "Maverick Capital", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Schonfeld", type: "lever", feedKey: "schonfeld", company: "Schonfeld", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Balyasny", type: "lever", feedKey: "balyasny", company: "Balyasny Asset Management", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Garda Capital", type: "lever", feedKey: "gardacapital", company: "Garda Capital", industry: "Hedge Fund", region: "North America", enabled: true },

  // Private Equity
  { name: "Bain Capital", type: "lever", feedKey: "baincapital", company: "Bain Capital", industry: "Private Equity", region: "North America", enabled: true },
  { name: "Warburg Pincus", type: "lever", feedKey: "warburgpincusllc", company: "Warburg Pincus", industry: "Private Equity", region: "North America", enabled: true },
  { name: "TA Associates", type: "lever", feedKey: "taassociates", company: "TA Associates", industry: "Private Equity", region: "North America", enabled: true },
  { name: "Ardian", type: "lever", feedKey: "ardian", company: "Ardian", industry: "Private Equity", region: "Europe", enabled: true },
  { name: "Partners Group", type: "lever", feedKey: "partnersgroup", company: "Partners Group", industry: "Private Equity", region: "Europe", enabled: true },

  // Fintech
  { name: "Stripe", type: "lever", feedKey: "stripe", company: "Stripe", industry: "Fintech", region: "North America", enabled: true },
  { name: "Plaid", type: "lever", feedKey: "plaid", company: "Plaid", industry: "Fintech", region: "North America", enabled: true },
  { name: "Brex", type: "lever", feedKey: "brex", company: "Brex", industry: "Fintech", region: "North America", enabled: true },
  { name: "Ramp", type: "lever", feedKey: "ramp", company: "Ramp", industry: "Fintech", region: "North America", enabled: true },
  { name: "Chime", type: "lever", feedKey: "chime", company: "Chime", industry: "Fintech", region: "North America", enabled: true },
  { name: "Mercury", type: "lever", feedKey: "mercury", company: "Mercury", industry: "Fintech", region: "North America", enabled: true },

  // Consulting
  { name: "BCG", type: "lever", feedKey: "bcg", company: "BCG", industry: "Consulting", region: "North America", enabled: true },
  { name: "Oliver Wyman", type: "lever", feedKey: "oliverwyman", company: "Oliver Wyman", industry: "Consulting", region: "North America", enabled: true },

  // ---- Greenhouse (HTML scrape, no public JSON API) ----
  { name: "Evercore", type: "greenhouse", feedKey: "evercore", company: "Evercore", industry: "Investment Banking", region: "North America", enabled: true },
  { name: "Citadel", type: "greenhouse", feedKey: "citadel", company: "Citadel", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Two Sigma", type: "greenhouse", feedKey: "twosigma", company: "Two Sigma", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Bridgewater (GH)", type: "greenhouse", feedKey: "bridgewater89", company: "Bridgewater", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Jane Street", type: "greenhouse", feedKey: "janestreet", company: "Jane Street", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "DRW", type: "greenhouse", feedKey: "drwcust", company: "DRW", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Hudson River Trading", type: "greenhouse", feedKey: "hudsontrading", company: "Hudson River Trading", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Optiver", type: "greenhouse", feedKey: "optiver", company: "Optiver", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "IMC Trading", type: "greenhouse", feedKey: "imc", company: "IMC Trading", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Jump Trading", type: "greenhouse", feedKey: "jumptrading", company: "Jump Trading", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "SIG", type: "greenhouse", feedKey: "sig", company: "SIG", industry: "Hedge Fund", region: "North America", enabled: true },
  { name: "Akuna Capital", type: "greenhouse", feedKey: "akunacapital", company: "Akuna Capital", industry: "Hedge Fund", region: "North America", enabled: true },

  // Venture Capital
  { name: "a16z", type: "greenhouse", feedKey: "a16z", company: "Andreessen Horowitz", industry: "Venture Capital", region: "North America", enabled: true },
  { name: "Benchmark", type: "greenhouse", feedKey: "benchmark", company: "Benchmark", industry: "Venture Capital", region: "North America", enabled: true },

  // ---- SmartRecruiters (public API) ----
  { name: "McKinsey", type: "smartrecruiters", feedKey: "McKinseyCompany", company: "McKinsey", industry: "Consulting", region: "North America", enabled: true },
  { name: "Bain & Co", type: "smartrecruiters", feedKey: "BainCompany", company: "Bain & Company", industry: "Consulting", region: "North America", enabled: true },

  // ---- Workday (excluded — no standard public API) ----
  // Goldman Sachs, Morgan Stanley, JPMorgan, Bank of America, Citi, Blackstone,
  // KKR, Apollo, Carlyle all use Workday. No standard JSON API exists.
  // These are listed here for reference but marked as unsupported.
  { name: "Goldman Sachs (Workday)", type: "workday-unsupported", feedKey: "goldmansachs", company: "Goldman Sachs", industry: "Investment Banking", region: "North America", enabled: false },
  { name: "Morgan Stanley (Workday)", type: "workday-unsupported", feedKey: "morganstanley", company: "Morgan Stanley", industry: "Investment Banking", region: "North America", enabled: false },
  { name: "Blackstone (Workday)", type: "workday-unsupported", feedKey: "blackstone", company: "Blackstone", industry: "Private Equity", region: "North America", enabled: false },
  { name: "KKR (Workday)", type: "workday-unsupported", feedKey: "kkr", company: "KKR", industry: "Private Equity", region: "North America", enabled: false },
  { name: "Apollo (Workday)", type: "workday-unsupported", feedKey: "apollo", company: "Apollo Global", industry: "Private Equity", region: "North America", enabled: false },
];

// ============================================================
// City Extraction
// Parses location strings into clean city names.
// ============================================================
export function extractCity(location: string): string {
  if (!location) return "Unknown";
  const cleaned = location
    .replace(/Remote[,\s-]*/gi, "")
    .replace(/Hybrid[,\s-]*/gi, "")
    .replace(/\(.*?\)/g, "")
    .replace(/\b(United States|USA|US)\b/gi, "")
    .trim();

  // Split on comma first
  const commaParts = cleaned.split(",");
  const firstSegment = commaParts[0]?.trim() || "";

  // If first segment looks like a city (not a country code or region)
  const countryCodes = /^(USA|UK|CA|AU|DE|FR|SG|HK|JP|CH|SE|NL|ES|IT|BR|MX|IN|AE|IE|LU|KY|BM|VG)$/i;
  const usStates = /^(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC|AS|GU|MP|PR|VI)$/i;

  if (firstSegment && !countryCodes.test(firstSegment) && !usStates.test(firstSegment) && firstSegment.length > 1) {
    // Title case the city name
    return firstSegment
      .split(" ")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }

  // Fall back to the second segment if first was a country/state
  const secondSegment = commaParts[1]?.trim() || "";
  if (secondSegment && !countryCodes.test(secondSegment)) {
    return secondSegment
      .split(" ")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  }

  return firstSegment || "Unknown";
}

// ============================================================
// Level Inference from Job Title
// ============================================================
export function inferLevel(title: string): string {
  const t = title.toLowerCase();
  if (/\bintern\b/i.test(t)) return "Intern";
  if (/\b(summer|off.cycle|placement|sandwich)\b/i.test(t)) return "Intern";
  if (/\bgraduate\b/i.test(t) && !/\bexperienced\b/i.test(t)) return "Analyst";
  if (/\b(analyst|junior)\b/i.test(t) && !/\bsenior\b/i.test(t)) return "Analyst";
  if (/\bsenior\s+analyst\b/i.test(t)) return "Associate";
  if (/\b(associate|mid.level|consultant)\b/i.test(t)) return "Associate";
  if (/\b(senior\s+associate|senior\s+consultant)\b/i.test(t)) return "VP";
  if (/\b(vp|vice\s*president|senior\s*vp|principal)\b/i.test(t)) return "VP";
  if (/\b(md|managing\s*director|partner|director|head\s+of)\b/i.test(t)) return "MD";
  if (/\b(quant|quantitative|research|engineer|software|developer|data\s*scientist)\b/i.test(t)) return "Associate";
  return "Analyst"; // Default for entry-level finance roles
}

// ============================================================
// Region Inference from Location
// ============================================================
export function inferRegion(location: string): string {
  const l = location.toLowerCase();
  const na = /(united states|usa|us\b|canada|toronto|new york|san francisco|chicago|boston|miami|houston|dallas|austin|seattle|los angeles|charlotte|dc|washington)/i;
  const eu = /(united kingdom|uk\b|london|frankfurt|paris|zurich|amsterdam|madrid|milan|stockholm|dublin|luxembourg|germany|france|switzerland|netherlands|spain|italy|sweden|ireland)/i;
  const asia = /(hong kong|singapore|tokyo|shanghai|beijing|mumbai|seoul|kuala lumpur|jakarta|china|japan|india|korea)/i;
  const oceania = /(australia|sydney|melbourne|brisbane|perth|new zealand|auckland|wellington)/i;
  const sa = /(brazil|mexico|argentina|chile|peru|colombia|sao paulo|rio|buenos aires|santiago|lima|bogota)/i;
  if (na.test(l)) return "North America";
  if (eu.test(l)) return "Europe";
  if (asia.test(l)) return "Asia";
  if (oceania.test(l)) return "Oceania";
  if (sa.test(l)) return "South America";
  return "North America"; // Default
}

// ============================================================
// ATS API Fetchers
// ============================================================

/**
 * Fetches jobs from Lever's public JSON API.
 * Lever has the best public API — returns clean JSON with no auth needed.
 * URL: https://api.lever.co/v0/postings/{company}?mode=json
 */
export async function fetchLeverJobs(company: string): Promise<Partial<JobListing>[]> {
  try {
    const url = `https://api.lever.co/v0/postings/${company}?mode=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const data = await res.json();
    return (Array.isArray(data) ? data : []).map((raw: unknown) => {
      const j = raw as Record<string, unknown>;
      const cats = (j.categories || {}) as Record<string, unknown>;
      const location = (cats.location || "Unknown") as string;
      return {
        company: cats.team ? String(cats.team) : company.charAt(0).toUpperCase() + company.slice(1),
        title: (j.text as string) || "Unknown Position",
        applyUrl: (j.hostedUrl as string) || (j.applyUrl as string) || "",
        fullLocation: location,
        city: extractCity(location),
        level: inferLevel((j.text as string) || ""),
        description: ((j.descriptionPlain || j.description || "") as string).slice(0, 500),
        source: `lever:${company}`,
        datePosted: (j.createdAt as string) || new Date().toISOString().split("T")[0],
        industry: "", // Filled by caller
        region: inferRegion(location),
      };
    });
  } catch { return []; }
}

/**
 * Fetches jobs from Greenhouse public job board.
 * Greenhouse does NOT have a public JSON API — we scrape embedded JSON data
 * from the HTML page. The JSON is embedded in a <script> tag as
 * window.__INITIAL_STATE__ or similar.
 */
export async function fetchGreenhouseJobs(boardName: string): Promise<Partial<JobListing>[]> {
  try {
    const url = `https://boards.greenhouse.io/${boardName}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const html = await res.text();

    // Try to extract embedded job data from the page
    // Greenhouse embeds job data in various script tags
    const patterns = [
      /"jobs"\s*:\s*(\[[^\]]*?\{[^}]*"title"[^}]*\}[^\]]*\])/,
      /window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});/,
      /"departments"\s*:\s*(\[[\s\S]*?\])/,
      /data-react-class="JobBoard"[^>]*data-react-props="([^"]*)"/,
    ];

    let jobs: Record<string, unknown>[] = [];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        try {
          const parsed = JSON.parse(match[1].replace(/&quot;/g, '"'));
          if (parsed.jobs) jobs = parsed.jobs;
          else if (Array.isArray(parsed)) {
            // Flatten departments into jobs
            const flat: Record<string, unknown>[] = [];
            for (const dept of parsed) {
              if (dept.jobs) flat.push(...(dept.jobs as Record<string, unknown>[]));
            }
            if (flat.length > 0) jobs = flat;
          }
          if (jobs.length > 0) break;
        } catch { /* continue to next pattern */ }
      }
    }

    // If embedded data extraction failed, try Greenhouse's unofficial API
    if (jobs.length === 0) {
      try {
        const apiUrl = `https://boards.greenhouse.io/embed/job_board?for=${boardName}`;
        const apiRes = await fetch(apiUrl, {
          headers: { "Accept": "application/json" },
          signal: AbortSignal.timeout(10000),
        });
        if (apiRes.ok) {
          const apiHtml = await apiRes.text();
          const jsonMatch = apiHtml.match(/"jobs"\s*:\s*(\[[\s\S]*?\])/);
          if (jsonMatch) {
            try { jobs = JSON.parse(jsonMatch[1]); } catch {}
          }
        }
      } catch { /* fall through */ }
    }

    return jobs.map((raw: unknown) => {
      const j = raw as Record<string, unknown>;
      const loc = (j.location || {}) as Record<string, unknown>;
      const location = (loc.name || j.location || "Unknown") as string;
      return {
        company: boardName.charAt(0).toUpperCase() + boardName.slice(1),
        title: (j.title as string) || "Unknown Position",
        applyUrl: (j.absolute_url as string) || `https://boards.greenhouse.io/${boardName}/jobs/${j.id}`,
        fullLocation: location,
        city: extractCity(location),
        level: inferLevel((j.title as string) || ""),
        description: "",
        source: `greenhouse:${boardName}`,
        datePosted: (j.updated_at as string) || new Date().toISOString().split("T")[0],
        industry: "",
        region: inferRegion(location),
      };
    });
  } catch { return []; }
}

/**
 * Fetches jobs from SmartRecruiters public API.
 * URL: https://api.smartrecruiters.com/v1/companies/{companyId}/postings
 */
export async function fetchSmartRecruitersJobs(companyId: string): Promise<Partial<JobListing>[]> {
  try {
    const url = `https://api.smartrecruiters.com/v1/companies/${companyId}/postings?limit=100`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const data = await res.json();
    return ((data.content || data.postings || []) as Record<string, unknown>[]).map((rawJob: unknown) => {
      const j = rawJob as Record<string, unknown>;
      const loc = (j.location || {}) as Record<string, unknown>;
      const customFields = (j.customField || []) as Record<string, unknown>[];
      const locField = customFields.find((f: Record<string, unknown>) => f.fieldId === "LOCATION");
      const location = (loc.city || loc.region || (locField && locField.valueLabel) || "Unknown") as string;
      return {
        company: companyId.charAt(0).toUpperCase() + companyId.slice(1),
        title: (j.name as string) || "Unknown Position",
        applyUrl: (j.applyUrl as string) || (j.ref as string) || "",
        fullLocation: location,
        city: extractCity(location),
        level: inferLevel((j.name as string) || ""),
        description: "",
        source: `smartrecruiters:${companyId}`,
        datePosted: (j.releasedDate as string) || new Date().toISOString().split("T")[0],
        industry: "",
        region: inferRegion(location),
      };
    });
  } catch { return []; }
}

// ============================================================
// Finance-Relevant Job Filter
// Filters out non-finance roles (e.g., software engineering, HR, marketing)
// ============================================================
const FINANCE_KEYWORDS = [
  "investment", "banking", "analyst", "associate", "trader", "trading",
  "quantitative", "quant", "portfolio", "risk", "research", "equity",
  "fixed income", "derivatives", "m&a", "merger", "acquisition", "capital markets",
  "private equity", "hedge fund", "venture", "asset management", "wealth",
  "corporate finance", "fp&a", "treasury", "credit", "structured",
  "debt", "leveraged", "fund", "investor", "sales and trading",
  "ibd", "s&t", "dcm", "ecm", "lev fin", "levfin",
  "strategy", "corporate development", "business development",
  "financial", "finance", "valuation", "modeling", "deal",
  "principal", "underwriter", "underwriting", "compliance officer",
  "operations analyst", "middle office", "back office",
];

const EXCLUDE_KEYWORDS = [
  "software engineer", "devops", "site reliability", "data engineer",
  "ux designer", "product designer", "recruiter", "talent acquisition",
  "hr business", "human resources", "office manager", "executive assistant",
  "it support", "help desk", "network engineer", "security engineer",
  "marketing manager", "content writer", "social media",
];

export function isFinanceJob(title: string): boolean {
  const t = title.toLowerCase();
  // Exclude clearly non-finance roles first
  for (const kw of EXCLUDE_KEYWORDS) {
    if (t.includes(kw)) return false;
  }
  // Must match at least one finance keyword
  for (const kw of FINANCE_KEYWORDS) {
    if (t.includes(kw)) return true;
  }
  // Default: include roles from finance firms that might not match keywords
  // (e.g., "2026 Summer Intern" at a bank)
  if (/\b(intern|summer|graduate|off.cycle|analyst|associate)\b/i.test(t)) return true;
  return false;
}

// ============================================================
// Deduplication
// ============================================================
export function dedupeListings(listings: Partial<JobListing>[]): Partial<JobListing>[] {
  const seen = new Set<string>();
  return listings.filter(j => {
    const key = `${j.company}|${j.title}|${j.city}`.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ============================================================
// Link Verification
// ============================================================
export async function verifyListing(listing: JobListing): Promise<JobListing> {
  try {
    const res = await fetch(listing.applyUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok || res.status === 403 || res.status === 401) {
      // 403/401 = blocked to bots but URL likely still valid
      return { ...listing, lastVerifiedAt: new Date().toISOString(), status: "active" };
    }
    return { ...listing, lastVerifiedAt: new Date().toISOString(), status: "stale" };
  } catch {
    return { ...listing, lastVerifiedAt: new Date().toISOString(), status: "stale" };
  }
}

// ============================================================
// Master Ingestion Runner
// ============================================================
export interface IngestionResult {
  totalFetched: number;
  afterDedup: number;
  afterFilter: number;
  active: number;
  sourcesRun: number;
  sourcesFailed: number;
  durationMs: number;
  listings: JobListing[];
  errors: string[];
}

export async function runFullIngestion(): Promise<IngestionResult> {
  const start = Date.now();
  const allListings: Partial<JobListing>[] = [];
  const errors: string[] = [];
  let sourcesRun = 0;
  let sourcesFailed = 0;

  const enabledSources = ATS_SOURCES.filter(s => s.enabled);

  // Fetch from all enabled sources in parallel batches of 5
  for (let i = 0; i < enabledSources.length; i += 5) {
    const batch = enabledSources.slice(i, i + 5);
    const batchResults = await Promise.all(
      batch.map(async (source) => {
        let results: Partial<JobListing>[] = [];
        try {
          if (source.type === "lever") {
            results = await fetchLeverJobs(source.feedKey);
          } else if (source.type === "greenhouse") {
            results = await fetchGreenhouseJobs(source.feedKey);
          } else if (source.type === "smartrecruiters") {
            results = await fetchSmartRecruitersJobs(source.feedKey);
          }
          // workday-unsupported: skip

          // Fill in source metadata
          results = results.map(r => ({
            ...r,
            company: source.company, // Override with canonical company name
            industry: source.industry,
            region: source.region,
          }));

          if (results.length > 0) sourcesRun++;
          else sourcesFailed++;
        } catch (e) {
          sourcesFailed++;
          errors.push(`${source.name}: ${e instanceof Error ? e.message : "fetch failed"}`);
        }
        return results;
      })
    );
    batchResults.forEach(r => allListings.push(...r));
  }

  // Filter to finance-relevant jobs only
  const financeJobs = allListings.filter(j => isFinanceJob(j.title || ""));

  // Deduplicate
  const deduped = dedupeListings(financeJobs);

  // Assign IDs and timestamps
  const now = new Date().toISOString();
  const listings: JobListing[] = deduped.map((j, i) => ({
    id: `ats-${Date.now().toString(36)}-${i}`,
    company: j.company || "Unknown",
    title: j.title || "Unknown Position",
    city: j.city || "Unknown",
    fullLocation: j.fullLocation || "Unknown",
    level: j.level || "Analyst",
    description: j.description || "",
    applyUrl: j.applyUrl || "",
    source: j.source || "ats",
    datePosted: j.datePosted || now.split("T")[0],
    lastVerifiedAt: now,
    status: "active", // All freshly ingested are active
    industry: j.industry || "Investment Banking",
    region: j.region || "North America",
  }));

  return {
    totalFetched: allListings.length,
    afterDedup: deduped.length,
    afterFilter: listings.length,
    active: listings.length,
    sourcesRun,
    sourcesFailed,
    durationMs: Date.now() - start,
    listings,
    errors,
  };
}

// ============================================================
// Audit Report
// ============================================================
export interface AuditReport {
  total: number;
  active: number;
  stale: number;
  archived: number;
  unverified: number;
  verifiedAt: string;
  issues: string[];
}

export async function auditJobListings(listings: (JobListing | { status: string; applyUrl?: string; city?: string; id: string | number })[]): Promise<AuditReport> {
  const report: AuditReport = {
    total: listings.length,
    active: 0,
    stale: 0,
    archived: 0,
    unverified: 0,
    verifiedAt: new Date().toISOString(),
    issues: [],
  };

  for (const listing of listings) {
    if (listing.status === "archived") { report.archived++; continue; }
    if (listing.status === "unverified") { report.unverified++; continue; }
    if (!listing.applyUrl) {
      report.issues.push(`Missing apply URL: ${listing.id}`);
      report.stale++;
      continue;
    }
    if (!listing.city || listing.city === "Unknown") {
      report.issues.push(`Missing city: ${listing.id}`);
    }

    // Only verify active listings with real URLs
    if (listing.status === "active" && listing.applyUrl) {
      try {
        const res = await fetch(listing.applyUrl, {
          method: "HEAD",
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok || res.status === 403) report.active++;
        else report.stale++;
      } catch {
        report.stale++;
      }
    }
  }

  return report;
}

// ============================================================
// Source Status Summary
// ============================================================
export function getSourceSummary() {
  const enabled = ATS_SOURCES.filter(s => s.enabled);
  const byType: Record<string, number> = {};
  const unsupported: string[] = [];

  for (const s of ATS_SOURCES) {
    if (s.type === "workday-unsupported") {
      unsupported.push(s.company);
    } else if (s.enabled) {
      byType[s.type] = (byType[s.type] || 0) + 1;
    }
  }

  return {
    totalSources: ATS_SOURCES.length,
    enabledSources: enabled.length,
    byType,
    unsupportedWorkday: unsupported,
    excludedPlatforms: [
      "LinkedIn (ToS prohibits scraping; Jobs API requires partnership)",
      "Indeed (ToS prohibits scraping; XML feed deprecated)",
      "Glassdoor (ToS prohibits scraping; no public API)",
      "iCIMS (no public API; each client has custom career site)",
      "Workday (per-tenant proprietary API; no standard endpoint)",
    ],
  };
}

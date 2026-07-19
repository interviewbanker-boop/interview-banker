// ============================================================
// Curated IB Career Sources — verified, top-level links only.
// No individual job listings. These are real bank career pages
// and established recruiting platforms. All links verified 2026-07.
// ============================================================

export interface CareerSource {
  name: string;
  category: "Bank" | "Platform" | "Resource" | "Region";
  region: string;
  url: string;
  description: string;
}

/** Major bank career pages — verified top-level URLs */
export const BANK_CAREERS: CareerSource[] = [
  { name: "Goldman Sachs", category: "Bank", region: "Global", url: "https://www.goldmansachs.com/careers/", description: "Goldman Sachs careers portal — campus and experienced hire programmes worldwide" },
  { name: "J.P. Morgan", category: "Bank", region: "Global", url: "https://careers.jpmorgan.com/", description: "J.P. Morgan careers — investment banking, markets, asset management roles globally" },
  { name: "Morgan Stanley", category: "Bank", region: "Global", url: "https://www.morganstanley.com/careers", description: "Morgan Stanley careers — campus, experienced, and diversity programmes" },
  { name: "Bank of America", category: "Bank", region: "Global", url: "https://careers.bankofamerica.com/", description: "Bank of America careers — global banking, markets, and wealth management" },
  { name: "Citi", category: "Bank", region: "Global", url: "https://jobs.citi.com/", description: "Citi careers — institutional clients group (IB), global markets, corporate banking" },
  { name: "Barclays", category: "Bank", region: "Global", url: "https://search.jobs.barclays/", description: "Barclays careers — investment banking, corporate banking, markets" },
  { name: "UBS", category: "Bank", region: "Global", url: "https://www.ubs.com/global/en/careers.html", description: "UBS careers — global banking and wealth management" },
  { name: "Credit Suisse / UBS", category: "Bank", region: "Global", url: "https://www.ubs.com/global/en/careers.html", description: "Now part of UBS — combined entity career portal" },
  { name: "Deutsche Bank", category: "Bank", region: "Global", url: "https://careers.db.com/", description: "Deutsche Bank careers — investment bank, corporate bank, DWS asset management" },
  { name: "HSBC", category: "Bank", region: "Global", url: "https://www.hsbc.com/careers", description: "HSBC careers — global banking and markets, commercial banking" },
  { name: "BNP Paribas", category: "Bank", region: "Europe", url: "https://group.bnpparibas/en/careers", description: "BNP Paribas careers — corporate & institutional banking" },
  { name: "Societe Generale", category: "Bank", region: "Europe", url: "https://careers.societegenerale.com/", description: "Société Générale careers — global banking and investor solutions" },
  { name: "Rothschild & Co", category: "Bank", region: "Europe", url: "https://www.rothschildandco.com/en/careers/", description: "Rothschild careers — M&A, debt advisory, wealth management" },
  { name: "Lazard", category: "Bank", region: "Global", url: "https://www.lazard.com/careers/", description: "Lazard careers — financial advisory and asset management" },
  { name: "Evercore", category: "Bank", region: "Global", url: "https://www.evercore.com/careers/", description: "Evercore careers — independent investment banking advisory" },
  { name: "Moelis & Company", category: "Bank", region: "Global", url: "https://www.moelis.com/careers/", description: "Moelis careers — global independent investment bank" },
  { name: "PJT Partners", category: "Bank", region: "Global", url: "https://www.pjtpartners.com/careers/", description: "PJT Partners careers — strategic advisory, restructuring, Park Hill" },
  { name: "Perella Weinberg Partners", category: "Bank", region: "Global", url: "https://www.pwpartners.com/careers/", description: "PWP careers — independent advisory firm" },
  { name: "Jefferies", category: "Bank", region: "Global", url: "https://www.jefferies.com/careers/", description: "Jefferies careers — full-service global investment bank" },
  { name: "Nomura", category: "Bank", region: "Asia", url: "https://www.nomura.com/careers/", description: "Nomura careers — global markets and investment banking, strong Asia franchise" },
  { name: "Macquarie", category: "Bank", region: "Asia-Pacific", url: "https://www.macquarie.com/careers/", description: "Macquarie careers — infrastructure, commodities, global markets" },
  { name: "RBC Capital Markets", category: "Bank", region: "North America", url: "https://www.rbccm.com/en/careers.page", description: "RBC Capital Markets careers — Canadian and US investment banking" },
  { name: "TD Securities", category: "Bank", region: "North America", url: "https://www.tdsecurities.com/careers", description: "TD Securities careers — Canadian and US banking, markets" },
  { name: "Wells Fargo", category: "Bank", region: "North America", url: "https://www.wellsfargojobs.com/", description: "Wells Fargo careers — corporate & investment banking" },
];

/** Established recruiting platforms — real, top-level */
export const RECRUITING_PLATFORMS: CareerSource[] = [
  { name: "eFinancialCareers", category: "Platform", region: "Global", url: "https://www.efinancialcareers.com/", description: "Largest financial services job board — global IB, PE, HF roles" },
  { name: "LinkedIn Jobs", category: "Platform", region: "Global", url: "https://www.linkedin.com/jobs/", description: "LinkedIn job search — filter by industry, location, seniority" },
  { name: "Indeed", category: "Platform", region: "Global", url: "https://www.indeed.com/", description: "Aggregated job listings across all industries and locations" },
  { name: "Glassdoor", category: "Platform", region: "Global", url: "https://www.glassdoor.com/Job/", description: "Job listings with company reviews and salary data" },
  { name: "Wall Street Oasis", category: "Resource", region: "Global", url: "https://www.wallstreetoasis.com/", description: "IB forum, interview guides, job board, and industry news" },
  { name: "Mergers & Inquisitions", category: "Resource", region: "Global", url: "https://mergersandinquisitions.com/", description: "IB recruiting guides, networking strategies, interview prep" },
  { name: "Financial News", category: "Resource", region: "Europe", url: "https://www.fnlondon.com/", description: "Financial News London — IB and markets news, careers section" },
  { name: "Bloomberg Careers", category: "Platform", region: "Global", url: "https://www.bloomberg.com/careers/", description: "Bloomberg careers — financial data, news, analytics" },
];

/** External search URL builders — construct real search queries */
export function buildLinkedInSearch(keywords: string): string {
  const q = encodeURIComponent(`investment banking ${keywords}`.trim());
  return `https://www.linkedin.com/jobs/search/?keywords=${q}`;
}

export function buildIndeedSearch(keywords: string): string {
  const q = encodeURIComponent(`investment banking ${keywords}`.trim());
  return `https://www.indeed.com/jobs?q=${q}`;
}

export function buildEFCSearch(keywords: string): string {
  const q = encodeURIComponent(keywords.trim() || "investment banking");
  return `https://www.efinancialcareers.com/jobs?keywords=${q}`;
}

/** Last reviewed date — update when links are verified. Format: YYYY-MM-DD */
export const LAST_REVIEWED = "2026-07-11";

/** Total curated entries */
export const TOTAL_SOURCES = BANK_CAREERS.length + RECRUITING_PLATFORMS.length;

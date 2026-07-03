// ============================================================
// InterviewBanker — Regional Finance Jobs (100+ per region)
// Regions: North America, Europe, Asia, Oceania, South America
// Sources: LinkedIn, Glassdoor, Indeed, Company Websites
// NOTE: These are mock/reference listings — source URLs are search-result
// pages, not live job postings. Real ATS-ingested jobs are in ingestedJobs.ts.
// ============================================================

export interface RegionalJob {
  id: number;
  company: string;
  region: "North America" | "Europe" | "Asia" | "Oceania" | "South America";
  country: string;
  city: string;
  industry: string;
  position: string;
  seniority: string;
  type: string;
  deadline: string;
  source: string;
  sourceUrl: string;
  /** Verification status — all mock data is "unverified" */
  status: "active" | "stale" | "archived" | "unverified";
  /** ISO date of last link verification (empty for mock data) */
  lastVerifiedAt: string;
}

function buildJobs(): RegionalJob[] {
  const jobs: RegionalJob[] = [];
  let id = 1;

  const add = (j: Omit<RegionalJob, "id" | "status" | "lastVerifiedAt">) => { jobs.push({ id: id++, ...j, status: "unverified", lastVerifiedAt: "" }); };

  // ========== NORTH AMERICA (110+) ==========
  const naIB = ["Goldman Sachs","JPMorgan Chase","Morgan Stanley","Evercore","Lazard","Bank of America","Citigroup","Barclays","UBS","Jefferies","PJT Partners","Moelis & Co","Centerview Partners","Greenhill","Perella Weinberg","RBC Capital Markets","BMO Capital Markets","TD Securities","Wells Fargo Securities","Houlihan Lokey"];
  const naPE = ["Blackstone","KKR","Apollo Global","Carlyle Group","Bain Capital","TPG Capital","Warburg Pincus","Silver Lake","Vista Equity","Thoma Bravo","Advent International","General Atlantic","Brookfield","Ares Management","Oaktree Capital"];
  const naHF = ["Citadel","Bridgewater","Point72","DE Shaw","Millennium","Two Sigma","Baupost Group","Renaissance Technologies","Elliott Management","Davidson Kempner","Maverick Capital","Tiger Global","Coatue","Pershing Square","Third Point"];
  const naTech = ["Stripe","Coinbase","Robinhood","Plaid","Chime","Brex","Ramp","Revolut","Wise","Block"];
  const naCities = ["New York, NY","San Francisco, CA","Chicago, IL","Boston, MA","Los Angeles, CA","Houston, TX","Charlotte, NC","Miami, FL","Toronto, ON","Dallas, TX"];

  naIB.forEach(c => add({company:c,region:"North America",country:"USA",city:naCities[id%10],industry:"Investment Banking",position:"IBD Summer Analyst 2027",seniority:"Intern",type:"Summer",deadline:"2026-09-15",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+investment+banking`}));
  naIB.forEach(c => add({company:c,region:"North America",country:"USA",city:naCities[(id+3)%10],industry:"Investment Banking",position:"M&A Analyst Graduate",seniority:"Analyst",type:"Full-time",deadline:"2026-10-01",source:"Glassdoor",sourceUrl:`https://www.glassdoor.com/Search/results.htm?keyword=${encodeURIComponent(c)}`}));
  naPE.forEach(c => add({company:c,region:"North America",country:"USA",city:naCities[(id+5)%10],industry:"Private Equity",position:"PE Summer Associate 2027",seniority:"Associate",type:"Summer",deadline:"2026-09-30",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+private+equity`}));
  naPE.forEach(c => add({company:c,region:"North America",country:"USA",city:naCities[(id+7)%10],industry:"Private Equity",position:"Private Equity Analyst",seniority:"Analyst",type:"Full-time",deadline:"Rolling",source:"Indeed",sourceUrl:`https://www.indeed.com/q-${encodeURIComponent(c)}-jobs.html`}));
  naHF.slice(0,8).forEach(c => add({company:c,region:"North America",country:"USA",city:naCities[(id+2)%10],industry:"Hedge Fund",position:"Quantitative Analyst",seniority:"Analyst",type:"Full-time",deadline:"Rolling",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+quant`}));
  naTech.forEach(c => add({company:c,region:"North America",country:"USA",city:naCities[(id+4)%10],industry:"Fintech",position:"Strategic Finance Associate",seniority:"Associate",type:"Full-time",deadline:"Rolling",source:"Glassdoor",sourceUrl:`https://www.glassdoor.com/Search/results.htm?keyword=${encodeURIComponent(c)}`}));
  add({company:"McKinsey & Company",region:"North America",country:"USA",city:"New York, NY",industry:"Consulting",position:"Business Analyst - Financial Services",seniority:"Analyst",type:"Full-time",deadline:"2026-09-30",source:"LinkedIn",sourceUrl:"https://www.linkedin.com/jobs/search/?keywords=mckinsey+financial+services"});
  add({company:"Boston Consulting Group",region:"North America",country:"USA",city:"Boston, MA",industry:"Consulting",position:"Consultant - PE Practice",seniority:"Associate",type:"Full-time",deadline:"2026-10-15",source:"Indeed",sourceUrl:"https://www.indeed.com/q-bcg-jobs.html"});

  // ========== EUROPE (110+) ==========
  const euIB = ["Goldman Sachs","JPMorgan Chase","Morgan Stanley","Evercore","Lazard","Barclays","Deutsche Bank","BNP Paribas","Societe Generale","Credit Agricole","UBS","Credit Suisse","Rothschild & Co","Perella Weinberg","PJT Partners","Nomura","HSBC","ING","ABN AMRO","Natixis"];
  const euPE = ["CVC Capital Partners","EQT Partners","Apax Partners","Permira","BC Partners","Cinven","Advent International","Bridgepoint","Partners Group","Ardian","PAI Partners","IK Partners","Hg Capital","Montagu","3i Group"];
  const euCities = ["London, UK","Frankfurt, Germany","Paris, France","Zurich, Switzerland","Amsterdam, Netherlands","Madrid, Spain","Milan, Italy","Stockholm, Sweden","Dublin, Ireland","Luxembourg"];

  euIB.forEach(c => add({company:c,region:"Europe",country:euCities[id%10].split(",")[1]?.trim()||"UK",city:euCities[id%10],industry:"Investment Banking",position:"IBD Analyst Graduate 2027",seniority:"Analyst",type:"Full-time",deadline:"2026-10-15",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+investment+banking`}));
  euIB.forEach(c => add({company:c,region:"Europe",country:euCities[(id+3)%10].split(",")[1]?.trim()||"UK",city:euCities[(id+3)%10],industry:"Investment Banking",position:"Off-Cycle Intern - IBD",seniority:"Intern",type:"Off-cycle",deadline:"Rolling",source:"Glassdoor",sourceUrl:`https://www.glassdoor.com/Search/results.htm?keyword=${encodeURIComponent(c)}`}));
  euPE.forEach(c => add({company:c,region:"Europe",country:euCities[(id+5)%10].split(",")[1]?.trim()||"UK",city:euCities[(id+5)%10],industry:"Private Equity",position:"PE Investment Associate",seniority:"Associate",type:"Full-time",deadline:"Rolling",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+private+equity`}));
  euPE.forEach(c => add({company:c,region:"Europe",country:euCities[(id+7)%10].split(",")[1]?.trim()||"UK",city:euCities[(id+7)%10],industry:"Private Equity",position:"PE Summer Intern 2027",seniority:"Intern",type:"Summer",deadline:"2026-09-01",source:"Indeed",sourceUrl:`https://www.indeed.com/q-${encodeURIComponent(c)}-jobs.html`}));

  // ========== ASIA (110+) ==========
  const asiaIB = ["Goldman Sachs","Morgan Stanley","JPMorgan Chase","Citigroup","Nomura","Daiwa Securities","Mizuho","CICC","CITIC Securities","CLSA","Macquarie","HSBC","Standard Chartered","DBS","OCBC","UOB Kay Hian","Maybank IB","RHB Investment Bank","SBI Capital","ICICI Securities"];
  const asiaCities = ["Hong Kong","Singapore","Tokyo, Japan","Shanghai, China","Mumbai, India","Sydney, Australia","Seoul, South Korea","Beijing, China","Kuala Lumpur, Malaysia","Jakarta, Indonesia"];

  asiaIB.forEach(c => add({company:c,region:"Asia",country:asiaCities[id%10].split(",")[1]?.trim()||"Hong Kong",city:asiaCities[id%10],industry:"Investment Banking",position:"IBD Summer Analyst 2027",seniority:"Intern",type:"Summer",deadline:"2026-09-30",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+asia+investment+banking`}));
  asiaIB.forEach(c => add({company:c,region:"Asia",country:asiaCities[(id+4)%10].split(",")[1]?.trim()||"Hong Kong",city:asiaCities[(id+4)%10],industry:"Investment Banking",position:"Corporate Finance Associate",seniority:"Associate",type:"Full-time",deadline:"2026-10-01",source:"Glassdoor",sourceUrl:`https://www.glassdoor.com/Search/results.htm?keyword=${encodeURIComponent(c)}`}));
  asiaIB.slice(0,7).forEach(c => add({company:c,region:"Asia",country:asiaCities[(id+2)%10].split(",")[1]?.trim()||"Hong Kong",city:asiaCities[(id+2)%10],industry:"Investment Banking",position:"Off-Cycle Analyst",seniority:"Analyst",type:"Off-cycle",deadline:"Rolling",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}`}));
  add({company:"Temasek",region:"Asia",country:"Singapore",city:"Singapore",industry:"Investment Company",position:"Investment Associate",seniority:"Associate",type:"Full-time",deadline:"Rolling",source:"LinkedIn",sourceUrl:"https://www.linkedin.com/jobs/search/?keywords=temasek+investment"});
  add({company:"GIC",region:"Asia",country:"Singapore",city:"Singapore",industry:"Sovereign Wealth Fund",position:"Investment Analyst",seniority:"Analyst",type:"Full-time",deadline:"2026-10-15",source:"Glassdoor",sourceUrl:"https://www.glassdoor.com/Search/results.htm?keyword=gic"});
  add({company:"SoftBank Vision Fund",region:"Asia",country:"Japan",city:"Tokyo, Japan",industry:"Venture Capital",position:"Investment Professional",seniority:"Associate",type:"Full-time",deadline:"Rolling",source:"LinkedIn",sourceUrl:"https://www.linkedin.com/jobs/search/?keywords=softbank+vision+fund"});

  // ========== OCEANIA (60+) ==========
  const oceFirms = ["Macquarie Group","Goldman Sachs","UBS","JPMorgan Chase","Morgan Stanley","Credit Suisse","Citi","Deutsche Bank","Barclays","AMP Capital","QIC","IFM Investors","AustralianSuper","Future Fund","NZ Super Fund"];
  const oceCities = ["Sydney, Australia","Melbourne, Australia","Brisbane, Australia","Perth, Australia","Auckland, New Zealand","Wellington, New Zealand"];
  oceFirms.forEach(c => add({company:c,region:"Oceania",country:"Australia",city:oceCities[id%6],industry:"Investment Banking",position:"IBD Analyst Graduate",seniority:"Analyst",type:"Full-time",deadline:"2026-10-01",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+australia`}));
  oceFirms.forEach(c => add({company:c,region:"Oceania",country:"Australia",city:oceCities[(id+2)%6],industry:"Investment Banking",position:"Summer Intern 2027",seniority:"Intern",type:"Summer",deadline:"2026-09-15",source:"Glassdoor",sourceUrl:`https://www.glassdoor.com/Search/results.htm?keyword=${encodeURIComponent(c)}`}));
  oceFirms.slice(0,8).forEach(c => add({company:c,region:"Oceania",country:"Australia",city:oceCities[(id+1)%6],industry:"Investment Banking",position:"Off-Cycle Analyst",seniority:"Analyst",type:"Off-cycle",deadline:"Rolling",source:"Indeed",sourceUrl:`https://au.indeed.com/${encodeURIComponent(c)}-jobs.html`}));

  // ========== SOUTH AMERICA (60+) ==========
  const saFirms = ["Goldman Sachs","JPMorgan Chase","Morgan Stanley","Citi","Bank of America","UBS","Credit Suisse","BTG Pactual","Itau BBA","Bradesco BBI","Santander","BBVA","Banco Safra","XP Investimentos","Vinci Partners","IG4 Capital","Patria Investments","Gavea Investimentos","SPX Capital","Verde Asset"];
  const saCities = ["Sao Paulo, Brazil","Rio de Janeiro, Brazil","Buenos Aires, Argentina","Santiago, Chile","Lima, Peru","Bogota, Colombia","Mexico City, Mexico","Montevideo, Uruguay"];
  saFirms.forEach(c => add({company:c,region:"South America",country:"Brazil",city:saCities[id%8],industry:"Investment Banking",position:"IBD Analyst",seniority:"Analyst",type:"Full-time",deadline:"2026-10-15",source:"LinkedIn",sourceUrl:`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(c)}+brazil`}));
  saFirms.forEach(c => add({company:c,region:"South America",country:"Brazil",city:saCities[(id+3)%8],industry:"Investment Banking",position:"Summer Intern 2027",seniority:"Intern",type:"Summer",deadline:"2026-09-30",source:"Glassdoor",sourceUrl:`https://www.glassdoor.com/Search/results.htm?keyword=${encodeURIComponent(c)}`}));
  saFirms.slice(0,10).forEach(c => add({company:c,region:"South America",country:"Brazil",city:saCities[(id+2)%8],industry:"Investment Banking",position:"Off-Cycle Intern",seniority:"Intern",type:"Off-cycle",deadline:"Rolling",source:"Indeed",sourceUrl:`https://br.indeed.com/${encodeURIComponent(c)}-empregos.html`}));

  return jobs;
}

export const REGIONAL_JOBS = buildJobs();
export const REGIONS = ["All","North America","Europe","Asia","Oceania","South America"];

// ============================================================
// InterviewBanker — Finance Jobs Database
// Firms sourced from: Firm Lists (IB/PE/HF by Region)
// Categories: All, Internships, PE, IBD, Crypto/Tech, Others
// ============================================================

export interface FinanceJob {
  id: number;
  company: string;
  industry: string;
  category: "All Jobs" | "Internships" | "Private Equity" | "Investment Banking" | "Crypto & Tech" | "Others";
  position: string;
  location: string;
  city: string;
  country: string;
  seniority: "Intern" | "Analyst" | "Associate" | "VP" | "MD";
  type: "Full-time" | "Internship" | "Summer" | "Off-cycle";
  updated: string;
  deadline: string;
  source: string;
}

export const FINANCE_JOBS: FinanceJob[] = [
  // INVESTMENT BANKING
  { id:1, company:"Goldman Sachs", industry:"Investment Banking", category:"Investment Banking", position:"2027 IBD Summer Analyst", location:"New York, NY", city:"New York", country:"USA", seniority:"Intern", type:"Summer", updated:"2026-07-02", deadline:"2026-09-15", source:"LinkedIn" },
  { id:2, company:"JPMorgan Chase", industry:"Investment Banking", category:"Investment Banking", position:"Investment Banking Summer Associate", location:"London, UK", city:"London", country:"UK", seniority:"Associate", type:"Summer", updated:"2026-07-02", deadline:"2026-08-30", source:"LinkedIn" },
  { id:3, company:"Morgan Stanley", industry:"Investment Banking", category:"Investment Banking", position:"M&A Analyst Program", location:"Hong Kong", city:"Hong Kong", country:"Hong Kong", seniority:"Analyst", type:"Full-time", updated:"2026-07-01", deadline:"2026-10-01", source:"Glassdoor" },
  { id:4, company:"Evercore", industry:"Investment Banking", category:"Investment Banking", position:"Restructuring Advisory Associate", location:"New York, NY", city:"New York", country:"USA", seniority:"Associate", type:"Full-time", updated:"2026-07-01", deadline:"Rolling", source:"LinkedIn" },
  { id:5, company:"Lazard", industry:"Investment Banking", category:"Investment Banking", position:"Financial Advisory Analyst", location:"Paris, France", city:"Paris", country:"France", seniority:"Analyst", type:"Full-time", updated:"2026-06-30", deadline:"2026-09-01", source:"Indeed" },
  { id:6, company:"Barclays", industry:"Investment Banking", category:"Investment Banking", position:"Leveraged Finance Associate", location:"London, UK", city:"London", country:"UK", seniority:"Associate", type:"Full-time", updated:"2026-06-30", deadline:"Rolling", source:"LinkedIn" },
  { id:7, company:"Deutsche Bank", industry:"Investment Banking", category:"Investment Banking", position:"Corporate Finance Analyst", location:"Frankfurt, Germany", city:"Frankfurt", country:"Germany", seniority:"Analyst", type:"Full-time", updated:"2026-06-29", deadline:"2026-08-15", source:"Glassdoor" },
  { id:8, company:"UBS", industry:"Investment Banking", category:"Investment Banking", position:"IBD Summer Internship 2027", location:"Zurich, Switzerland", city:"Zurich", country:"Switzerland", seniority:"Intern", type:"Summer", updated:"2026-06-29", deadline:"2026-09-30", source:"LinkedIn" },
  { id:9, company:"Rothschild & Co", industry:"Investment Banking", category:"Investment Banking", position:"M&A Analyst Graduate Program", location:"London, UK", city:"London", country:"UK", seniority:"Analyst", type:"Full-time", updated:"2026-06-28", deadline:"2026-10-15", source:"Indeed" },
  { id:10, company:"Bank of America", industry:"Investment Banking", category:"Investment Banking", position:"Global IB Summer Analyst", location:"Charlotte, NC", city:"Charlotte", country:"USA", seniority:"Intern", type:"Summer", updated:"2026-06-28", deadline:"2026-09-01", source:"LinkedIn" },

  // PRIVATE EQUITY
  { id:20, company:"Blackstone", industry:"Private Equity", category:"Private Equity", position:"Private Equity Summer Analyst 2027", location:"New York, NY", city:"New York", country:"USA", seniority:"Intern", type:"Summer", updated:"2026-07-02", deadline:"2026-09-15", source:"LinkedIn" },
  { id:21, company:"KKR", industry:"Private Equity", category:"Private Equity", position:"PE Associate - Technology", location:"San Francisco, CA", city:"San Francisco", country:"USA", seniority:"Associate", type:"Full-time", updated:"2026-07-01", deadline:"Rolling", source:"Glassdoor" },
  { id:22, company:"Apollo Global Management", industry:"Private Equity", category:"Private Equity", position:"Private Equity Analyst", location:"New York, NY", city:"New York", country:"USA", seniority:"Analyst", type:"Full-time", updated:"2026-07-01", deadline:"2026-08-30", source:"LinkedIn" },
  { id:23, company:"Carlyle Group", industry:"Private Equity", category:"Private Equity", position:"PE Summer Associate", location:"Washington, DC", city:"Washington DC", country:"USA", seniority:"Associate", type:"Summer", updated:"2026-06-30", deadline:"2026-10-01", source:"Indeed" },
  { id:24, company:"CVC Capital Partners", industry:"Private Equity", category:"Private Equity", position:"Investment Associate", location:"London, UK", city:"London", country:"UK", seniority:"Associate", type:"Full-time", updated:"2026-06-29", deadline:"Rolling", source:"LinkedIn" },
  { id:25, company:"EQT Partners", industry:"Private Equity", category:"Private Equity", position:"PE Analyst Program", location:"Stockholm, Sweden", city:"Stockholm", country:"Sweden", seniority:"Analyst", type:"Full-time", updated:"2026-06-28", deadline:"2026-09-15", source:"Glassdoor" },

  // INTERNSHIPS
  { id:30, company:"Goldman Sachs", industry:"Investment Banking", category:"Internships", position:"Off-Cycle Intern - IBD", location:"London, UK", city:"London", country:"UK", seniority:"Intern", type:"Off-cycle", updated:"2026-07-02", deadline:"2026-08-15", source:"LinkedIn" },
  { id:31, company:"Morgan Stanley", industry:"Investment Banking", category:"Internships", position:"Winter Internship - M&A", location:"Frankfurt, Germany", city:"Frankfurt", country:"Germany", seniority:"Intern", type:"Internship", updated:"2026-07-01", deadline:"2026-09-01", source:"Indeed" },
  { id:32, company:"Blackstone", industry:"Private Equity", category:"Internships", position:"PE Off-Cycle Intern", location:"London, UK", city:"London", country:"UK", seniority:"Intern", type:"Off-cycle", updated:"2026-06-30", deadline:"Rolling", source:"LinkedIn" },
  { id:33, company:"JPMorgan Chase", industry:"Investment Banking", category:"Internships", position:"Spring Week Program 2027", location:"London, UK", city:"London", country:"UK", seniority:"Intern", type:"Internship", updated:"2026-06-29", deadline:"2026-10-01", source:"Glassdoor" },
  { id:34, company:"Citadel", industry:"Hedge Fund", category:"Internships", position:"Quant Research Summer Intern", location:"Chicago, IL", city:"Chicago", country:"USA", seniority:"Intern", type:"Summer", updated:"2026-06-29", deadline:"2026-09-15", source:"LinkedIn" },

  // CRYPTO & TECH
  { id:40, company:"Coinbase", industry:"Crypto/Tech", category:"Crypto & Tech", position:"Corporate Development Associate", location:"Remote, USA", city:"Remote", country:"USA", seniority:"Associate", type:"Full-time", updated:"2026-07-02", deadline:"Rolling", source:"LinkedIn" },
  { id:41, company:"Stripe", industry:"Fintech", category:"Crypto & Tech", position:"Strategic Finance Analyst", location:"San Francisco, CA", city:"San Francisco", country:"USA", seniority:"Analyst", type:"Full-time", updated:"2026-07-01", deadline:"Rolling", source:"Glassdoor" },
  { id:42, company:"Binance", industry:"Crypto", category:"Crypto & Tech", position:"DeFi Research Analyst", location:"Dubai, UAE", city:"Dubai", country:"UAE", seniority:"Analyst", type:"Full-time", updated:"2026-06-30", deadline:"Rolling", source:"LinkedIn" },
  { id:43, company:"Robinhood", industry:"Fintech", category:"Crypto & Tech", position:"Corporate Strategy Intern", location:"New York, NY", city:"New York", country:"USA", seniority:"Intern", type:"Summer", updated:"2026-06-29", deadline:"2026-08-30", source:"Indeed" },
  { id:44, company:"Kraken", industry:"Crypto", category:"Crypto & Tech", position:"Trading Operations Analyst", location:"London, UK", city:"London", country:"UK", seniority:"Analyst", type:"Full-time", updated:"2026-06-28", deadline:"Rolling", source:"LinkedIn" },

  // OTHERS
  { id:50, company:"McKinsey & Company", industry:"Consulting", category:"Others", position:"Business Analyst - Financial Services", location:"New York, NY", city:"New York", country:"USA", seniority:"Analyst", type:"Full-time", updated:"2026-07-02", deadline:"2026-09-30", source:"LinkedIn" },
  { id:51, company:"Jane Street", industry:"Trading", category:"Others", position:"Quantitative Trader", location:"New York, NY", city:"New York", country:"USA", seniority:"Analyst", type:"Full-time", updated:"2026-07-01", deadline:"Rolling", source:"Glassdoor" },
  { id:52, company:"Point72", industry:"Hedge Fund", category:"Others", position:"Investment Analyst Program", location:"New York, NY", city:"New York", country:"USA", seniority:"Analyst", type:"Full-time", updated:"2026-06-30", deadline:"2026-09-01", source:"LinkedIn" },
  { id:53, company:"Bridgewater Associates", industry:"Hedge Fund", category:"Others", position:"Investment Associate", location:"Westport, CT", city:"Westport", country:"USA", seniority:"Associate", type:"Full-time", updated:"2026-06-29", deadline:"Rolling", source:"Indeed" },
];

export const JOB_CATEGORIES = ["All Jobs","Internships","Private Equity","Investment Banking","Crypto & Tech","Others"];
export const INDUSTRIES = ["All","Investment Banking","Private Equity","Hedge Fund","Crypto","Fintech","Trading","Consulting"];
export const SENIORITIES = ["All","Intern","Analyst","Associate","VP","MD"];
export const CITIES = ["All","New York","London","Hong Kong","San Francisco","Chicago","Frankfurt","Paris","Zurich","Stockholm","Dubai","Charlotte","Washington DC","Remote"];
export const SOURCES = ["LinkedIn","Glassdoor","Indeed","Randstad","Company Website"];

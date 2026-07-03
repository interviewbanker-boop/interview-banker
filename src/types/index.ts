// ============================================================
// Gank Interview - TypeScript Type Definitions
// ============================================================

// ---- Navigation ----
export interface NavItem {
  label: string;
  href?: string;
  children?: NavChild[];
}

export interface NavChild {
  label: string;
  href: string;
  description?: string;
}

// ---- Hero ----
export interface CompanyLogo {
  name: string;
  src: string;
  alt: string;
}

// ---- Features ----
export interface FeatureCard {
  icon: string;
  title: string;
  description: string;
}

// ---- Platform Support ----
export interface Platform {
  name: string;
  src: string;
  alt: string;
}

// ---- Code Demo ----
export interface CodeDemoFile {
  name: string;
  language: string;
  code: string;
}

// ---- Competitor Comparison ----
export interface ComparisonRow {
  feature: string;
  gank: string | boolean;
  cluely: string | boolean;
  interviewCoder: string | boolean;
  competitorIn: string | boolean;
  competitorWa: string | boolean;
  competitorGou: string | boolean;
}

export interface ComparisonProduct {
  key: string;
  name: string;
  recommended?: boolean;
  price: string;
  originalPrice?: string;
  discount?: string;
}

// ---- Testimonials ----
export interface Testimonial {
  id: number;
  company: string;
  companyLogo: string;
  userName: string;
  userAvatar: string;
  quote: string;
  tags: string[];
  verified: boolean;
}

// ---- FAQ ----
export interface FAQItem {
  question: string;
  answer: string;
}

// ---- Pricing ----
export interface PricingFeature {
  name: string;
  free: string | boolean;
  pro: string | boolean;
  flagship: string | boolean;
}

export interface PricingTier {
  key: string;
  name: string;
  price: number;
  unit: string;
  originalPrice?: number;
  discount?: string;
  badge?: string;
  cta: string;
  highlighted?: boolean;
}

// ---- Blog ----
export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  author: string;
  date: string;
  category: string;
  image: string;
}

// ---- Campus Recruitment ----
export interface CampusJob {
  id: number;
  company: string;
  type: "Fall" | "Spring" | "Internship";
  locations: string[];
  updatedAt: string;
  link?: string;
}

// ---- Page Content ----
export interface PageContent {
  nav: NavItem[];
  hero: {
    tagline: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    companyLogos: CompanyLogo[];
  };
  features: FeatureCard[];
  platforms: Platform[];
  comparison: {
    products: ComparisonProduct[];
    rows: ComparisonRow[];
  };
  testimonials: Testimonial[];
  faqs: FAQItem[];
  pricing: PricingTier[];
  pricingFeatures: PricingFeature[];
  blogPosts: BlogPost[];
  campusJobs: CampusJob[];
}

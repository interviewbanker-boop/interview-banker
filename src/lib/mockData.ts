// ============================================================
// InterviewBanker — Mock Data (English)
// ============================================================

import type { NavItem, CompanyLogo, FeatureCard, Platform, ComparisonProduct, ComparisonRow, Testimonial, FAQItem, PricingTier, PricingFeature, CampusJob } from "@/types";
import { formatVoiceMinutes } from "@/lib/plans";

// ---- Navigation ----
export const navItems: NavItem[] = [
  { label: "Features", children: [
    { label: "AI Assistant", href: "/get-started", description: "Real-time interview coaching" },
    { label: "Question Bank", href: "/question-bank", description: "Extensive interview questions" },
    { label: "Study Resources", href: "/campus?tab=resources", description: "Curated learning materials" },
    { label: "Finance Quiz", href: "/app/self-test", description: "Built-in skills evaluation tool" },
  ]},
  { label: "Job Board", href: "/campus" },
  { label: "Pricing", href: "/pricing" },
  { label: "Docs", href: "/docs" },
];

// ---- Hero ----
export const heroContent = {
  tagline: "Land Your Six-Figure Investment Banking Job",
  subtitle: "1,000+ questions, live AI coaching, 127 downloadable models, 83 CV templates, and 94 research tools — everything you need to break into high-paying finance, in one platform.",
  primaryCta: "Get Started",
  secondaryCta: "Download Client",
};

export const companyLogos: CompanyLogo[] = [
  { name: "Goldman Sachs", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/AntGroup.svg", alt: "Goldman Sachs" },
  { name: "JPMorgan", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/Tencent.svg", alt: "JPMorgan" },
  { name: "Morgan Stanley", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/bytedance.svg", alt: "Morgan Stanley" },
  { name: "Barclays", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/chinaunicom.svg", alt: "Barclays" },
  { name: "Google", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/google.svg", alt: "Google" },
  { name: "Evercore", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/huawei.svg", alt: "Evercore" },
  { name: "Lazard", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/xiaomi.svg", alt: "Lazard" },
  { name: "Apple", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/apple.svg", alt: "Apple" },
  { name: "Citadel", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/baidu.svg", alt: "Citadel" },
  { name: "Meta", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/meta.svg", alt: "Meta" },
];

// ---- Voice AI Features ----
export const voiceFeatures: FeatureCard[] = [
  { icon: "Mic", title: "Smart Audio Capture", description: "Real-time interviewer audio capture with high-accuracy English transcription." },
  { icon: "Brain", title: "Real-Time AI Analysis", description: "AI generates precise answer suggestions based on your knowledge base and resume." },
  { icon: "EyeOff", title: "Perfect Stealth Mode", description: "Completely invisible to interviewer — passes screen sharing and tab-switch detection." },
  { icon: "Refresh", title: "Auto Post-Interview Review", description: "Detailed post-interview report highlighting performance on every question." },
];

// ---- Platform Support ----
export const platforms: Platform[] = [
  { name: "Zoom", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/tencentMeeting.svg", alt: "Zoom" },
  { name: "Microsoft Teams", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/beiSen.svg", alt: "Microsoft Teams" },
  { name: "Google Meet", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/saiMa.png", alt: "Google Meet" },
  { name: "Webex", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/webex.webp", alt: "Webex" },
  { name: "Chrome", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/chrome.svg", alt: "Chrome Browser" },
  { name: "Edge", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/edge.svg", alt: "Edge Browser" },
  { name: "HackerRank", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/feiShu.svg", alt: "HackerRank" },
  { name: "CodeSignal", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/dingDing.svg", alt: "CodeSignal" },
  { name: "CoderPad", src: "https://cdn.gankinterview.cn/apps/web/_next/static/media/zoom.svg", alt: "CoderPad" },
];

// ---- Competitor Comparison ----
export const comparisonProducts: ComparisonProduct[] = [
  { key: "ib", name: "InterviewBanker", recommended: true, price: "€29.99/mo", originalPrice: "€59.99/mo", discount: "Save 50%" },
  { key: "cluely", name: "Cluely", price: "€35.00/mo" },
  { key: "interviewCoder", name: "Interview Coder", price: "€55.00/mo" },
  { key: "competitorA", name: "Competitor A", price: "—" },
  { key: "competitorB", name: "Competitor B", price: "—" },
  { key: "competitorC", name: "Competitor C", price: "—" },
];

export const comparisonRows: ComparisonRow[] = [
  { feature: "Screenshot Question Solver", gank: "Industry Leading", cluely: "Partial", interviewCoder: "Industry Leading", competitorIn: "Limited", competitorWa: "Limited", competitorGou: "—" },
  { feature: "Real-Time Voice Recognition", gank: "Industry Leading", cluely: "—", interviewCoder: "—", competitorIn: "—", competitorWa: "—", competitorGou: "Partial" },
  { feature: "Zero Configuration", gank: true, cluely: false, interviewCoder: false, competitorIn: false, competitorWa: false, competitorGou: true },
  { feature: "No Eye Movement Detection", gank: true, cluely: "Partial", interviewCoder: "Partial", competitorIn: "—", competitorWa: "—", competitorGou: "—" },
  { feature: "Focus/Keystroke Detection Risk", gank: "Very Low", cluely: "High", interviewCoder: "Medium", competitorIn: "High", competitorWa: "High", competitorGou: "High" },
  { feature: "Other Detection Risks", gank: "Very Low", cluely: "High", interviewCoder: "Medium", competitorIn: "—", competitorWa: "—", competitorGou: "—" },
  { feature: "Keyboard & Mouse Undetectable", gank: true, cluely: false, interviewCoder: false, competitorIn: false, competitorWa: false, competitorGou: false },
  { feature: "Price", gank: `€29.99/mo — ${formatVoiceMinutes("pro")} voice min + full content library`, cluely: "€35/mo", interviewCoder: "€55/mo", competitorIn: "—", competitorWa: "—", competitorGou: "—" },
];

// ---- Testimonials ----
export const testimonials: Testimonial[] = [
  { id: 1, company: "Goldman Sachs & Google", companyLogo: "meta", userName: "Career Switcher", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/1.jpg", quote: "Failed all my CS courses but still landed offers at Goldman and Google! This platform completely changed how I prepare for interviews.", tags: ["Career Switch", "Dual Offers"], verified: true },
  { id: 2, company: "JPMorgan", companyLogo: "xiaomi", userName: "Finance Grad", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/2.jpg", quote: "Got my JPMorgan offer! The AI feedback flagged so many issues in my practice answers that I never would have noticed on my own.", tags: ["AI-Powered Prep", "JPM Offer"], verified: true },
  { id: 3, company: "Morgan Stanley", companyLogo: "ant", userName: "Zero to Hero", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/3.jpg", quote: "3 months from beginner to Morgan Stanley! The AI hints guided me step by step instead of just giving answers.", tags: ["Zero to Hero", "MS Offer"], verified: true },
  { id: 4, company: "Evercore", companyLogo: "tencent", userName: "Scene Master", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/4.jpg", quote: "Evercore offer secured! The AI puts technical concepts into real deal scenarios — exactly what boutique banks test for.", tags: ["Evercore Offer", "Real Scenarios"], verified: true },
  { id: 5, company: "Barclays", companyLogo: "bytedance", userName: "Gap Year Success", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/5.jpg", quote: "Six-month gap, practiced for three weeks with this platform, and landed Barclays IBD. The AI interviewer rebuilt my confidence.", tags: ["Gap Year Win", "Barclays Offer"], verified: true },
  { id: 6, company: "Lazard", companyLogo: "google", userName: "Stress Interview Pro", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/6.jpg", quote: "After daily AI practice, no interviewer could shake me — stress interviews, pressure tests, all felt routine.", tags: ["Stress Proof", "Lazard Offer"], verified: true },
  { id: 7, company: "Citadel", companyLogo: "huawei", userName: "First Try Pass", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/7.jpg", quote: "Passed Citadel on my first attempt! Created a custom 'high-pressure' AI interviewer and the real thing felt like practice.", tags: ["Citadel Offer", "First Try"], verified: true },
  { id: 8, company: "Apple", companyLogo: "apple", userName: "Strategic Thinker", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/8.jpg", quote: "Landed Apple Corp Dev! The AI had me practice ecosystem strategy questions that actually came up in the interview.", tags: ["Apple Offer", "Strategy Win"], verified: true },
  { id: 9, company: "Goldman & Google", companyLogo: "google", userName: "Excel to IB", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/9.jpg", quote: "Former accountant — used AI practice to develop real banking interview skills. Offers from Goldman AND Google!", tags: ["Career Pivot", "Dual Offers"], verified: true },
];

// ---- FAQ ----
export const faqs: FAQItem[] = [
  { question: "Are virtual machines or dual devices safer than InterviewBanker?", answer: "No. Modern interview platforms detect VMs and dual-device setups. InterviewBanker uses WebRTC standard protocols for true stealth mode — completely invisible from the interviewer's perspective with no detection risk. VM and dual-device approaches are actually more likely to trigger security alerts." },
  { question: "Can I use InterviewBanker outside the US?", answer: "Yes. InterviewBanker has global acceleration nodes. Whether you're in Europe, Asia, Australia, or the Americas, you'll get smooth performance. Our AI models support multiple languages including English, Mandarin, and more." },
  { question: "If I upgrade from Pro to Premium, do my remaining Pro days expire?", answer: "No. Remaining Pro days convert to Premium at a 2:1 ratio. For example, 30 remaining Pro days become 15 Premium days. You can view conversion details in your account settings." },
  { question: "How do I contact support?", answer: "Email us at interviewbanker@gmail.com or join our support group. Paid subscribers get access to priority support channels with dedicated customer success managers." },
];

// ---- Pricing ----
export const pricingTiers: PricingTier[] = [
  { key: "free", name: "Free", price: 0, unit: "month", cta: "Start Free" },
  { key: "pro", name: "Pro", price: 29.99, unit: "month", badge: "Recommended", cta: "Get Pro", highlighted: true },
  { key: "flagship", name: "Premium", price: 79.99, unit: "month", badge: "Best Value", cta: "Get Premium" },
];

export const pricingFeatures: PricingFeature[] = [
  // Voice allowance strings derive from PLANS (src/lib/plans.ts) — the single
  // source of truth for plan minute limits.
  { name: "AI Assistant (voice minutes)", free: "—", pro: `${formatVoiceMinutes("pro")} min/month`, flagship: `${formatVoiceMinutes("premium")} min/month` },
  { name: "Question Bank (1,000+)", free: "✅", pro: "✅", flagship: "✅" },
  { name: "Course Library", free: "✅", pro: "✅", flagship: "✅" },
  { name: "CV Templates (83)", free: "✅ Browse", pro: "✅ Browse", flagship: "✅ Browse" },
  { name: "Research Toolkit (94)", free: "✅", pro: "✅", flagship: "✅" },
  { name: "Downloadable Resources (127)", free: "—", pro: "✅", flagship: "✅" },
  { name: "Quiz Customization", free: "—", pro: "✅", flagship: "✅" },
  { name: "Finance Quizzes", free: "✅", pro: "✅", flagship: "✅" },
  { name: "AI Hints & Feedback", free: "—", pro: "✅", flagship: "✅" },
  { name: "Answer Model Answers", free: "✅", pro: "✅", flagship: "✅" },
  { name: "Application Tracker", free: "✅", pro: "✅", flagship: "✅" },
  { name: "Community Forum", free: "✅", pro: "✅", flagship: "✅" },
  { name: "Job Board & Career Hub", free: "✅", pro: "✅", flagship: "✅" },
];

// ---- Campus Recruitment ----
export const campusJobs: CampusJob[] = [
  { id: 1, company: "Goldman Sachs", type: "Fall" as const, locations: ["New York", "London", "Hong Kong", "Singapore"], updatedAt: "2026-06-28" },
  { id: 2, company: "JPMorgan Chase", type: "Spring" as const, locations: ["New York"], updatedAt: "2026-06-28" },
  { id: 3, company: "Morgan Stanley", type: "Spring" as const, locations: ["London"], updatedAt: "2026-06-28" },
  { id: 4, company: "Evercore | Elite Advisory", type: "Fall" as const, locations: ["New York"], updatedAt: "2026-06-28" },
  { id: 5, company: "Lazard", type: "Spring" as const, locations: ["Paris"], updatedAt: "2026-06-28" },
  { id: 6, company: "Barclays IBD", type: "Spring" as const, locations: ["London"], updatedAt: "2026-06-28" },
  { id: 7, company: "Citadel Securities", type: "Spring" as const, locations: ["Chicago"], updatedAt: "2026-06-28" },
  { id: 8, company: "Bank of America", type: "Spring" as const, locations: ["Charlotte"], updatedAt: "2026-06-28" },
];

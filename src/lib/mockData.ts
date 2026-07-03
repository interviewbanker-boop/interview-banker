// ============================================================
// InterviewBanker — Mock Data (English)
// ============================================================

import type { NavItem, CompanyLogo, FeatureCard, Platform, ComparisonProduct, ComparisonRow, Testimonial, FAQItem, PricingTier, PricingFeature, BlogPost, CampusJob } from "@/types";

// ---- Navigation ----
export const navItems: NavItem[] = [
  { label: "Features", children: [
    { label: "AI Assistant", href: "/get-started", description: "Real-time interview support" },
    { label: "Mock Interviews", href: "/mock-interview", description: "AI-powered practice sessions" },
    { label: "Interview Hub", href: "/app/interviews", description: "Practice with AI feedback and tracking" },
    { label: "Question Bank", href: "/question-bank", description: "Extensive interview questions" },
    { label: "Study Resources", href: "/campus?tab=resources", description: "Curated learning materials" },
    { label: "Finance Quiz", href: "/app/self-test", description: "Built-in skills evaluation tool" },
  ]},
  { label: "Job Board", href: "/campus" },
  { label: "Pricing", href: "/pricing" },
  { label: "Docs", href: "/docs" },
  { label: "Blog", href: "/blog" },
];

// ---- Hero ----
export const heroContent = {
  tagline: "The Next Generation AI-Powered Interview Preparation Platform",
  subtitle: "From research and resume optimization to mock interviews, exam prep, real-time interview assistance, and post-interview analysis — one platform for your complete preparation journey.",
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
  { icon: "Mic", title: "Smart Audio Capture", description: "Real-time interviewer audio capture with 98% accuracy in English and multi-language support." },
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
  { feature: "Price", gank: "€29.99/mo — Unlimited interviews + 8hrs voice", cluely: "€35/mo", interviewCoder: "€55/mo", competitorIn: "—", competitorWa: "—", competitorGou: "—" },
];

// ---- Testimonials ----
export const testimonials: Testimonial[] = [
  { id: 1, company: "Goldman Sachs & Google", companyLogo: "meta", userName: "Career Switcher", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/1.jpg", quote: "Failed all my CS courses but still landed offers at Goldman and Google! This platform completely changed how I prepare for interviews.", tags: ["Career Switch", "Dual Offers"], verified: true },
  { id: 2, company: "JPMorgan", companyLogo: "xiaomi", userName: "Finance Grad", userAvatar: "https://cdn.gankinterview.cn/apps/web/_next/static/media/2.jpg", quote: "Got my JPMorgan offer! The AI flagged so many issues in my mock interviews that I never would have noticed on my own.", tags: ["AI-Powered Prep", "JPM Offer"], verified: true },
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
  { key: "pro", name: "Pro", price: 29.99, unit: "month", originalPrice: 59.99, discount: "Save 50%", badge: "Recommended", cta: "Get Pro", highlighted: true },
  { key: "flagship", name: "Premium", price: 79.99, unit: "month", originalPrice: 119.99, discount: "Save 33%", badge: "Best Value", cta: "Get Premium" },
];

export const pricingFeatures: PricingFeature[] = [
  { name: "Stealth Mode", free: "—", pro: true, flagship: true },
  { name: "Voice Model", free: "Basic", pro: "Advanced", flagship: "Premium" },
  { name: "AI Model Tier", free: "Basic", pro: "Advanced", flagship: "Premium" },
  { name: "Interview Hours", free: "—", pro: "2hrs/week", flagship: "10hrs/week" },
  { name: "Exam Attempts", free: "3/day", pro: "Unlimited", flagship: "Unlimited" },
  { name: "Custom AI Models", free: "—", pro: true, flagship: true },
  { name: "Knowledge Base", free: "—", pro: true, flagship: true },
  { name: "Doc Uploads to KB", free: "—", pro: "3/week", flagship: "30/week" },
  { name: "Mock Interviews", free: "3/week", pro: "10/week", flagship: "30/week" },
  { name: "Voice Input", free: "—", pro: true, flagship: true },
  { name: "Interviewer Audio Capture", free: "—", pro: true, flagship: true },
  { name: "Report Export", free: "—", pro: true, flagship: true },
  { name: "Answer Suggestions", free: "—", pro: true, flagship: true },
  { name: "Resume Parsing", free: true, pro: true, flagship: true },
  { name: "Resume Editing", free: true, pro: true, flagship: true },
  { name: "Template Preview", free: true, pro: true, flagship: true },
  { name: "JD Customization", free: "—", pro: true, flagship: true },
  { name: "Translation & Polishing", free: "—", pro: true, flagship: true },
  { name: "PDF Export", free: "—", pro: true, flagship: true },
  { name: "Campus Job Listings", free: true, pro: true, flagship: true },
  { name: "Study Materials", free: true, pro: true, flagship: true },
  { name: "Question Bank", free: true, pro: true, flagship: true },
  { name: "Community Support", free: "—", pro: true, flagship: true },
  { name: "Feature Requests", free: "—", pro: true, flagship: true },
  { name: "Email Support", free: true, pro: true, flagship: true },
];

// ---- Blog Posts ----
export const blogPosts: BlogPost[] = [
  { slug: "/blog/leetcode-will-eventually-be-flattened-by-ai", title: "AI Will Eventually Flatten LeetCode — But Math Remains the Ultimate Moat", description: "When AI can autocomplete code and recite patterns, mathematical literacy becomes the true differentiator in technical interviews.", author: "Jimmy Lauren", date: "2026-06-06", category: "Interview Prep", image: "https://cms.gankinterview.com/api/media/file/tmp5qsg0ld0.jpg" },
  { slug: "/blog/stop-worshiping-prompts", title: "Stop Worshipping Prompts: The Real Moat of 2026 AI Agents is Harness Engineering", description: "What separates production-grade AI agents isn't clever prompting — it's the control harness architecture underneath.", author: "Jimmy Lauren", date: "2026-06-06", category: "Technology", image: "https://cms.gankinterview.com/api/media/file/tmpbbegedq0.jpg" },
  { slug: "/blog/star-method-for-technical-interviews", title: "Great at Coding But Failed the HR Round? Reframe STAR Using a Product Marketing Mindset", description: "Treat yourself as the product — the STAR method is about narrative, not bullet points.", author: "Jimmy Lauren", date: "2026-06-06", category: "Interview Prep", image: "https://cms.gankinterview.com/api/media/file/tmpost6c2ot.jpg" },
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

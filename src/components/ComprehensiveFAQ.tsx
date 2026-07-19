"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ChevronDownIcon, ArrowRightIcon } from "@/components/icons";
import Link from "next/link";

interface FAQItem { q: string; a: string; }
interface FAQCategory { name: string; items: FAQItem[]; }

const faqData: FAQCategory[] = [
  {
    name: "Features & Functions",
    items: [
      { q: "What interview platforms does InterviewBanker support?", a: "InterviewBanker works with all major platforms including Zoom, Microsoft Teams, Google Meet, Webex, Chrome, Edge, and HackerRank. It runs invisibly alongside any video conferencing or browser-based interview platform." },
      { q: "How does the AI interview feedback work?", a: "During a Live Coach session, our AI captures each question and your answer, then analyzes the response across multiple dimensions: technical accuracy, clarity, structure, terminology use, and confidence. You receive a score (0-100) with specific strengths and improvement suggestions." },
      { q: "Can I practice for specific companies?", a: "Yes! Set a target company when configuring your AI Assistant session, and browse company-tagged questions in the Question Bank for Goldman Sachs, JPMorgan, Morgan Stanley, Evercore, Lazard, and more." },
      { q: "How much AI practice is included in each plan?", a: "The AI Assistant's live voice features are plan-based: Pro (€29.99/month) includes 500 voice minutes per month, and Premium (€79.99/month) includes 1,500 voice minutes per month. The question bank, quizzes, and course library are available on every plan." },
      { q: "What types of questions are in the quiz library?", a: "We have 6 finance quizzes covering LBO Basics (10 questions), Valuation Methods (15), Investment Banking Fundamentals (15), Accounting Crash Course (15), Market Knowledge (15), and M&A Deal Mechanics (15). All questions include detailed explanations." },
      { q: "How does the interview notes feature work?", a: "Create, organize, and export interview notes with our rich text editor. Tag notes by company, difficulty, and topic. Link notes to specific interviews. Pro and Premium users can export notes as PDF, Word, or Markdown." },
      { q: "Is there a mobile version available?", a: "InterviewBanker is fully responsive and works on all mobile browsers (iPhone, Android, iPad). You can record interviews using your phone's microphone. Native mobile apps are in development." },
      { q: "Can I share my notes with others?", a: "Yes! You can share notes with other users by generating a share link. Set permissions as view-only or editable. This is great for study groups and peer review." },
    ],
  },
  {
    name: "Pricing & Subscriptions",
    items: [
      { q: "What's included in the Free plan?", a: "The Free plan includes: 3 interviews/month, 50+ practice quizzes, 10 interview notes, AI chatbot access, and basic analytics. No credit card required." },
      { q: "How does the Pro plan (€29.99/month) compare?", a: "Pro includes: 50 interviews/month, all quizzes, unlimited notes, note export (PDF/Word/Markdown), advanced analytics, priority support, and no advertisements." },
      { q: "What does the Premium plan (€79.99/month) offer?", a: "Premium includes everything in Pro plus: 1-on-1 expert feedback, custom interview recordings, monthly coaching sessions, guaranteed 24-hour support response, and early access to new features." },
      { q: "Can I upgrade or downgrade anytime?", a: "Yes! You can upgrade or downgrade at any time. Upgrades take effect immediately. Downgrades take effect at the end of your current billing period. Prorated credits are applied for mid-cycle upgrades." },
      { q: "Do you offer student discounts?", a: "Yes! We offer a 50% discount for verified students. Use your .edu email address to verify. Valid for up to 4 years of undergraduate or graduate study." },
      { q: "What is the refund policy?", a: "30-day money-back guarantee on Pro and Premium plans. If you're not satisfied, request a full refund within 30 days — no questions asked. After 30 days, prorated refunds are available." },
    ],
  },
  {
    name: "Geography & Accessibility",
    items: [
      { q: "Can I use InterviewBanker outside the United States?", a: "Yes! InterviewBanker is available globally. Our infrastructure runs on Google Cloud in the EU (europe-west1), providing fast performance across Europe, Asia, Americas, and Australia." },
      { q: "What languages does the AI support?", a: "The AI feedback and transcription currently work best in English. We're actively developing support for additional languages. The chatbot FAQ database is English-only at this time." },
      { q: "Does InterviewBanker work offline?", a: "Most features require an internet connection. The chatbot FAQ data loads with the page. A Progressive Web App (PWA) with offline support is planned for a future release." },
      { q: "Which browsers are supported?", a: "InterviewBanker works best on Chrome (recommended), Firefox, Safari, and Edge. For audio recording, Chrome and Firefox provide the best compatibility. Mobile browsers on iOS and Android are fully supported." },
    ],
  },
  {
    name: "AI Bot & Assistance",
    items: [
      { q: "How does the AI Finance Assistant chatbot work?", a: "The chatbot searches our knowledge base of 78+ FAQs covering finance concepts, platform features, and interview tips. Type any question and get instant answers. The chatbot appears on every page (bottom-right corner)." },
      { q: "What finance topics does the chatbot cover?", a: "The chatbot covers: Valuation (DCF, WACC, comps), LBO mechanics, M&A deal structures, Accounting fundamentals, Market knowledge (rates, bonds, spreads), Private Equity fund structures, and Investment Banking processes." },
      { q: "Is the AI feedback accurate?", a: "Our AI feedback is powered by AI and trained on investment banking interview evaluation criteria. While highly accurate, it should be used as a coaching tool — not a replacement for human feedback. Scores provide directional guidance on your performance." },
      { q: "Can I trust the AI's technical explanations?", a: "The AI's finance knowledge is based on industry-standard frameworks used by investment banks. All quiz answers include detailed explanations with references. For complex topics, cross-reference with official study materials." },
      { q: "How does AI privacy work?", a: "Your interview recordings and transcripts are never used to train public AI models. Anonymized data may be used to improve our feedback algorithms. Personal information is never shared with third parties." },
    ],
  },
  {
    name: "Support & Help",
    items: [
      { q: "How do I contact customer support?", a: "Multiple ways: Chat widget (bottom-right), email interviewbanker@gmail.com (24-hour response), or the Contact page. Pro users get 2-hour priority response. Premium users get guaranteed 24-hour response." },
      { q: "What if my audio isn't recording?", a: "Check browser permissions (Settings → Microphone → Allow). Try a different browser (Chrome works best). Restart your browser. Test your microphone on another site. If the issue persists, contact support." },
      { q: "How do I reset my account settings?", a: "Go to Settings → General. You can modify profile information, notification preferences, and interview difficulty preferences. For password reset, use the magic link sent to your email on the login page." },
      { q: "Can I delete my account?", a: "Yes. Go to Settings → Security → Danger Zone → Delete Account. Confirm by typing DELETE. Your data is permanently removed from active view. Certain transaction records are retained for 5 years per legal requirements." },
      { q: "Where can I find the privacy policy?", a: "Our Privacy Policy is available at /legal/privacy-policy. It covers data collection, usage, security, GDPR rights, and advertising practices." },
    ],
  },
  {
    name: "Billing & Subscriptions",
    items: [
      { q: "What payment methods are accepted?", a: "We use Paddle as our payment processor. All major credit/debit cards are accepted (Visa, Mastercard, Amex). Paddle handles VAT calculation and remittance in 170+ countries automatically." },
      { q: "How does billing work?", a: "Subscriptions are billed monthly or annually. Annual billing saves 20%. Your payment method is charged automatically at the beginning of each billing cycle. You'll receive an email receipt for each payment." },
      { q: "Can I get an invoice for my subscription?", a: "Yes! Paddle automatically generates and sends invoices for every payment. You can view your invoice history on the Billing page under Settings. Invoices include proper VAT documentation for your country." },
      { q: "What happens if my payment fails?", a: "We'll notify you via email if a payment fails. You'll have a 7-day grace period to update your payment method before your subscription is paused. No data is lost during this period." },
    ],
  },
  {
    name: "Articles & Learning",
    items: [
      { q: "Do you have educational content?", a: "Yes! Our Blog features articles on finance interview preparation, industry trends, and career advice. Topics include: STAR method for investment banking, DCF walkthroughs, and bank-specific preparation guides." },
      { q: "How often is content updated?", a: "Our question bank and quiz content are regularly reviewed and updated. Blog articles are published monthly. The FAQ database is continuously expanded based on user questions and feedback." },
      { q: "Can I contribute content or suggest features?", a: "We welcome feedback! Use the chatbot or email interviewbanker@gmail.com to suggest new questions, features, or improvements. Premium users can submit feature requests with priority review." },
    ],
  },
];

export default function ComprehensiveFAQ() {
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [openQ, setOpenQ] = useState<string | null>(null);

  return (
    <section className="py-16 bg-white">
      <div className="container-page max-w-3xl">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-foreground">Frequently Asked Questions</h2>
          <p className="mt-3 text-muted-foreground">Everything you need to know about InterviewBanker</p>
        </div>

        <div className="space-y-4">
          {faqData.map((cat) => (
            <div key={cat.name} className="border border-border rounded-xl overflow-hidden">
              <button
                onClick={() => setOpenCat(openCat === cat.name ? null : cat.name)}
                className="w-full flex items-center justify-between px-5 py-4 bg-muted/20 hover:bg-muted/40 transition-colors text-left"
              >
                <span className="font-semibold text-foreground">{cat.name}</span>
                <ChevronDownIcon size={16} className={cn("text-muted-foreground transition-transform shrink-0", openCat === cat.name && "rotate-180")} />
              </button>
              {openCat === cat.name && (
                <div className="divide-y divide-border">
                  {cat.items.map((item) => (
                    <div key={item.q}>
                      <button
                        onClick={() => setOpenQ(openQ === item.q ? null : item.q)}
                        className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-muted/10 transition-colors"
                      >
                        <span className="text-sm font-medium text-foreground pr-4">{item.q}</span>
                        <ChevronDownIcon size={14} className={cn("text-muted-foreground transition-transform shrink-0", openQ === item.q && "rotate-180")} />
                      </button>
                      {openQ === item.q && (
                        <div className="px-5 pb-4">
                          <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <p className="text-sm text-muted-foreground mb-4">Still have questions? We&apos;re here to help.</p>
          <Link
            href="mailto:interviewbanker@gmail.com"
            className="inline-flex items-center gap-2 bg-gradient-brand text-white px-6 py-3 rounded-xl text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Contact Support
            <ArrowRightIcon size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

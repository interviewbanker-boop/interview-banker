// ============================================================
// InterviewBanker — Complete FAQ Database (80+ entries)
// Categories: Account, Features, Technical, Finance, Bank-Specific
// ============================================================

export interface FAQEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
  keywords: string[];
}

export const WEBSITE_FAQS: FAQEntry[] = [
  // ---- ACCOUNT & GETTING STARTED (10) ----
  { id:"web-01", category:"Account", keywords:["create account","sign up","register","new account","join"],
    question:"How do I create an account?",
    answer:"1. Click 'Sign In' at the top right of any page. 2. Select the 'Create Account' tab. 3. Enter your email, choose a username, create a password (min. 8 characters with letters and numbers), and select your country. 4. Accept the Terms of Service and Privacy Policy. 5. Click 'Create Account'. 6. Check your email to verify your address. No credit card required for a free account." },
  { id:"web-02", category:"Account", keywords:["plans","pricing","free vs pro","subscription","what can i get"],
    question:"What's the difference between Free, Pro, and Premium plans?",
    answer:"Free (€0/month): Access to the Question Bank, finance quizzes, course library, community forum, and the application tracker. Pro (€29.99/month): 500 AI Assistant voice minutes/month, real-time AI hints, downloadable resources, quiz customization, favorite questions, priority support. Premium (€79.99/month): Everything in Pro plus 1,500 AI Assistant voice minutes/month and feature request priority. All paid plans include a 1-day free trial. Yearly billing saves 20%." },
  { id:"web-03", category:"Account", keywords:["upgrade","get pro","premium","payment","subscribe"],
    question:"How do I upgrade my account?",
    answer:"Click your profile icon → Settings → go to Subscription page. Choose Pro or Premium and click Upgrade. You'll be redirected to our secure payment processor (Paddle) to complete checkout. Activation is instant. You can upgrade anytime and downgrade with prorated refunds." },
  { id:"web-04", category:"Account", keywords:["forgot password","reset password","change password"],
    question:"How do I reset my password?",
    answer:"Go to the login page and click 'Forgot password?' below the password field. Enter your email address and click the button — you'll receive a password reset link via email. Follow the link to set a new password. If you don't see the email, check your spam folder." },
  { id:"web-05", category:"Account", keywords:["delete account","remove account","close account","deactivate"],
    question:"Can I delete my account?",
    answer:"Yes. Go to Settings → Security → Danger Zone → Delete Account. Confirm by typing DELETE. Your account and all associated data will be permanently removed. Note: certain data may be retained for legal purposes per our privacy policy." },
  { id:"web-06", category:"Account", keywords:["privacy","security","data","safe","encryption"],
    question:"Is my data safe and private?",
    answer:"Yes. We use HTTPS encryption, Firebase security (Google's infrastructure), hashed authentication, and optional two-factor authentication. We are GDPR compliant. Your data is never sold to third parties. All data is stored in the EU region." },
  { id:"web-07", category:"Account", keywords:["student discount","education","university","discount"],
    question:"Do you offer student discounts?",
    answer:"Yes! We offer a 50% discount for students. Verify your status with a .edu email address and upload your student ID. The discount is valid for 4 years. Contact interviewbanker@gmail.com with your student documentation." },
  { id:"web-08", category:"Account", keywords:["mobile","phone","app","ios","android"],
    question:"Can I use InterviewBanker on mobile?",
    answer:"Yes! The website is fully responsive and works on all mobile browsers — iPhone, Android, iPad. All features including interview recording work on mobile. You can record using your phone's microphone. Native iOS and Android apps are coming soon." },
  { id:"web-09", category:"Account", keywords:["help","support","contact","email","assistance","bug"],
    question:"How do I contact customer support?",
    answer:"Multiple ways: Chat widget (bottom-right corner of every page) for instant help, email interviewbanker@gmail.com (24-hour response), or join our community Slack. Pro/Premium users get priority support with 2-hour response time." },
  { id:"web-10", category:"Account", keywords:["refund","money back","return","reimbursement"],
    question:"What's your refund policy?",
    answer:"30-day money-back guarantee on Pro and Premium plans. If you're unsatisfied for any reason, request a full refund within 30 days — no questions asked. After 30 days, prorated refunds are available for the unused portion of your subscription." },

  // ---- FEATURES & HOW TO USE (12) ----
  { id:"web-11", category:"Features", keywords:["record interview","start interview","practice interview","record audio"],
    question:"How do I record an interview?",
    answer:"Go to AI Assistant from the sidebar, pick your interview stage and target company, then launch a Live Coach session. The AI transcribes the conversation in real time, detects questions, and generates AI-scored notes (0-100) on your answers. Sessions are saved to your history with full transcripts." },
  { id:"web-12", category:"Features", keywords:["practice quiz","take quiz","quiz","test myself"],
    question:"How do I take practice quizzes?",
    answer:"Go to Dashboard → Quizzes. Browse 7 quizzes by topic (LBO Basics, Valuation Methods, IB Fundamentals, Accounting Crash Course, Market Knowledge, M&A Deal Mechanics, Finance Recruiting & Interview Prep). Click Start, answer all questions, submit. You'll see your score, correct answers with explanations, and time spent. You can retake any quiz — your best score is tracked." },
  { id:"web-13", category:"Features", keywords:["create note","interview notes","take notes","note template"],
    question:"How do I create interview notes?",
    answer:"Go to Dashboard → Notes. Click '+ New Note'. Fill in the title, select company/category/difficulty, add tags, and write your content. Click Save. Notes support rich text, auto-save, version history, linking to interviews, and export to PDF/Word/Markdown. You can also share notes with other users." },
  { id:"web-14", category:"Features", keywords:["chatbot","ai assistant","ask question","finance question"],
    question:"How do I use the Help Assistant chatbot?",
    answer:"Click the chat bubble in the bottom-right corner of any page to open the Help Assistant. Ask questions about using the website — account help, navigating features, troubleshooting, understanding plans, and more. The assistant is powered by AI and searches our FAQ database to find relevant answers. If it can't help, you can escalate directly to our support team from within the chat." },
  { id:"web-15", category:"Features", keywords:["analytics","progress","performance","statistics","improvement"],
    question:"How do I track my progress?",
    answer:"Your Dashboard shows key metrics: interviews completed, quizzes taken, notes created, and recent activity. The Self-Assessment tool tracks your test scores with history. Interview and exam pages show your performance over time with status tracking (Upcoming, Completed, Passed, Failed)." },
  { id:"web-16", category:"Features", keywords:["share","send progress","invite","friend","group"],
    question:"Can I share my progress with others?",
    answer:"Yes! Use the Invites page to invite friends — both you and your friend get rewards. Notes can be shared via link. Your profile and progress are private by default — you control what to share. Group study features are in development." },
  { id:"web-17", category:"Features", keywords:["difficulty","analyst associate vp","level","change level"],
    question:"How do I change my difficulty level?",
    answer:"Go to Settings → Profile → Interview Preferences. Select your target level: Analyst (entry-level), Associate (mid-level), or VP (senior). This adjusts the questions you receive in interviews, quizzes, and self-tests. You can change this anytime." },
  { id:"web-18", category:"Features", keywords:["link interview","connect note","related interview"],
    question:"How do I link interviews to notes?",
    answer:"When creating a note, you can tag the company and category to associate it with your interview preparation. Notes are organized by company, difficulty, and topic for easy reference. Full auto-linking from interview sessions is coming soon." },
  { id:"web-19", category:"Features", keywords:["export","download","pdf","word","markdown"],
    question:"How do I export my notes?",
    answer:"Notes can be downloaded in the format you need. Pro and Premium users can export notes as PDF, Word (.docx), or Markdown (.md) files. The export button is available in the note detail view. Free users can copy note content manually." },
  { id:"web-20", category:"Features", keywords:["company","practice company","bank","which bank"],
    question:"How do I prepare for specific banks?",
    answer:"Filter your practice by company. Set a target company when configuring your AI Assistant session, and browse company-tagged questions in the question bank — including Goldman Sachs, JPMorgan, Morgan Stanley, Evercore, Lazard, and more. Our finance quizzes cover the technical topics these banks focus on." },
  { id:"web-21", category:"Features", keywords:["retake","do over","record again","better score"],
    question:"Can I retake an interview for a better score?",
    answer:"Yes! All quizzes can be retaken — your best score is tracked. Self-assessment tests can be retaken with different configurations. Live Coach sessions can be run as often as your plan's voice minutes allow. The goal is improvement through practice." },
  { id:"web-22", category:"Features", keywords:["template","resume template","cv template"],
    question:"What resume templates are available?",
    answer:"The Resume Builder offers formatting templates for building your CV. Pro and Premium users get access to premium templates and export options." },

  // ---- RECENTLY ADDED FEATURES ----
  { id:"web-37", category:"Features", keywords:["live coach","real time","coaching","voice","speech"],
    question:"What is Live Coach and how does it work?",
    answer:"Live Coach is a real-time AI interview practice tool. Launch it from the AI Assistant page: pick your interview stage and target company, then click 'Launch Live Coach.' It captures your browser audio (tab or mic or both), transcribes speech in real time, and provides instant AI hints when questions are detected. It also generates automated notes on your responses. Sessions are saved automatically. Best used with Chrome or Firefox." },
  { id:"web-38", category:"Features", keywords:["recruitment progress","application tracker","track applications","apply"],
    question:"How do I track my job applications?",
    answer:"Go to Applications in the sidebar to open the Application Tracker. Add an application with company name, role, and location. Track each application through 8 status stages: Saved → Applied → Interviewing → Offer Received → Accepted/Rejected/Withdrawn/Completed. When an application is marked Interviewing, you can set the interview stage and launch the AI Assistant directly. Marking an application as Completed lets you write feedback, which can be shared to the Community forum." },
  { id:"web-39", category:"Features", keywords:["favorite","star","save question","bookmark"],
    question:"How do I save questions for later?",
    answer:"In the Question Bank (Resources → Question Bank), click the star icon next to any question to favorite it. Your favorites are saved to your browser, so you can build a personal study set and revisit it any time." },

  // ---- TECHNICAL ISSUES (8) ----
  { id:"web-23", category:"Technical", keywords:["audio not recording","no sound","mic not working","permission"],
    question:"My audio isn't recording. What do I do?",
    answer:"1. Check browser permissions: Chrome Settings → Privacy → Microphone → Allow. 2. Test your microphone on another site. 3. Try a different browser (Chrome/Firefox work best). 4. Restart your browser completely. 5. Check your device isn't muted. 6. Try a different microphone if available. If the issue persists, contact interviewbanker@gmail.com." },
  { id:"web-24", category:"Technical", keywords:["low score","score bad","poor performance"],
    question:"Why is my interview score low?",
    answer:"Scores are based on clarity, content accuracy, structure, time management, and confidence. Common reasons for lower scores: unclear speech, incomplete answers, incorrect concepts, too many filler words, or rushing. Improvement tips: practice out loud, record and review yourself, slow down, use specific examples, and structure answers with intro → body → conclusion." },
  { id:"web-25", category:"Technical", keywords:["slow","loading","lag","delay","freeze"],
    question:"Why is the website loading slowly?",
    answer:"1. Check your internet connection (speedtest.net — 10+ Mbps recommended). 2. Clear your browser cache (Ctrl+Shift+Delete). 3. Try a different browser. 4. Close other applications. 5. Disable browser extensions (ad blockers can slow things down). 6. Restart your device. If issues persist, contact support." },
  { id:"web-26", category:"Technical", keywords:["error","error message","bug","something went wrong"],
    question:"I'm getting an error message. What should I do?",
    answer:"1. Refresh the page (most issues resolve with a refresh). 2. Clear your browser cache. 3. Try a different browser. 4. Check you're on the latest browser version. 5. Take a screenshot of the error. 6. Email interviewbanker@gmail.com with: what you were doing, the error message, your browser, and your device type." },
  { id:"web-27", category:"Technical", keywords:["delete interview","clear history","remove interview"],
    question:"How do I clear my interview history?",
    answer:"Interview and exam records on the dashboard are demo/mock data for preview purposes. Your actual practice data from quizzes and self-tests is stored in your browser's local storage. Self-test history can be cleared from the Self-Assessment page using the 'Clear History' button." },
  { id:"web-28", category:"Technical", keywords:["offline","no internet","airplane mode"],
    question:"Does InterviewBanker work offline?",
    answer:"Currently, InterviewBanker requires an internet connection for most features. The chatbot FAQ data loads with the page. A Progressive Web App (PWA) with offline support is planned for a future release. For now, ensure you have a stable connection when recording interviews or taking timed tests." },
  { id:"web-29", category:"Technical", keywords:["browser","supported","chrome","safari","firefox"],
    question:"Which browsers are supported?",
    answer:"InterviewBanker works best on Chrome (recommended), Firefox, Safari, and Edge. For audio recording features, Chrome and Firefox provide the best compatibility. Make sure your browser is updated to the latest version. Mobile browsers on iOS and Android are fully supported." },
  { id:"web-30", category:"Technical", keywords:["microphone permission","allow mic","grant access"],
    question:"How do I grant microphone permission?",
    answer:"When you first try to record, your browser will show a permission prompt — click 'Allow'. If you accidentally denied: Chrome: click the lock icon in the address bar → Microphone → Allow. Safari: System Preferences → Security & Privacy → Microphone → check your browser. Firefox: click the mic icon in the address bar → Allow." },

  // ---- TIPS & BEST PRACTICES (6) ----
  { id:"web-31", category:"Tips", keywords:["interview prep","how to prepare","preparation tips","study guide"],
    question:"What's the best way to prepare for finance interviews?",
    answer:"Week 1: Take all 6 finance quizzes to build fundamentals (LBO, DCF, Valuation, Accounting, Markets, M&A). Week 2: Study model answers in the question bank and run Live Coach practice sessions. Week 3: Focus on company-specific prep for your target banks. Week 4: Move to Associate/VP difficulty. Use the Self-Assessment tool to track improvement. Consistency matters more than intensity — daily practice beats cramming." },
  { id:"web-32", category:"Tips", keywords:["goldman interview","jpm","morgan stanley","bank specific"],
    question:"How do I prepare for a specific bank?",
    answer:"Research: Review the company profiles in our system. Practice: Use bank-specific interview presets. Technical: Focus on the topics that bank emphasizes (e.g., Goldman = complex DCF, JPM = broad knowledge). Behavioral: Practice 'Why this bank?' with specific recent deals. Use the Interview Notes to create company research summaries." },
  { id:"web-33", category:"Tips", keywords:["record every interview","should i record","how often record"],
    question:"Should I record every practice session?",
    answer:"Early stage (first 20 sessions): Record and review every one — crucial for building fundamentals. Mid stage (20-50): Record 50% to check progress. Advanced (50+): Record 25% for spot checks. Always record company-specific prep. Recording helps you identify filler words, pacing issues, and areas for improvement." },
  { id:"web-34", category:"Tips", keywords:["time management","how long","study schedule"],
    question:"How much time should I spend preparing?",
    answer:"For a typical 4-week preparation timeline: 10-15 hours/week. Break it into: 40% technical study (quizzes, self-test), 30% spoken practice and Live Coach sessions, 20% notes and review, 10% company research. Use the Dashboard to track your weekly activity. The key is consistency — 2 hours daily is better than 10 hours on weekends." },
  { id:"web-35", category:"Tips", keywords:["nervous","confidence","anxiety","stress"],
    question:"How do I manage interview anxiety?",
    answer:"1. Practice regularly — familiarity reduces anxiety. 2. Speak your answers out loud in Live Coach sessions to simulate real conditions. 3. Review your scores over time — seeing improvement builds confidence. 4. Start with easier difficulty and work up. 5. Practice answers out loud and listen to yourself — you'll notice you sound better than you think. 6. Remember: the AI feedback is for coaching, not judgment." },
  { id:"web-36a", category:"Tips", keywords:["goldman sachs","goldman","gs","jpmorgan","morgan stanley","bank specific","target bank"],
    question:"How do I prepare for Goldman Sachs or other target banks?",
    answer:"Goldman Sachs emphasizes complex valuation and DCF. JPMorgan tests broad knowledge. Morgan Stanley focuses on market knowledge. On InterviewBanker: set your target bank in the AI Assistant session config, filter quizzes by topic, and browse company-tagged questions in the question bank to see what topics each firm emphasizes. Create Interview Notes for each target bank to organize your research." },
  // ---- BANK-SPECIFIC INTERVIEW FAQs (3) ----
  { id:"bank-01", category:"Investment Banking", keywords:["goldman","gs","goldman sachs interview","prepare goldman"],
    question:"How do I prepare for a Goldman Sachs interview?",
    answer:"Goldman Sachs emphasizes complex valuation and DCF. Expect ~5 interview rounds. Round 1: basic technical (DCF walkthrough). Later rounds: complex cases, strategy, and behavioral every round. On InterviewBanker: complete the valuation/LBO quizzes, study company-tagged questions in the question bank, and practice answers out loud in Live Coach sessions. Key tip: know DCF inside-out — Goldman loves it. Understand M&A mechanics deeply. Know their recent deals. Be ready to defend your valuation approach." },
  { id:"bank-02", category:"Investment Banking", keywords:["jpm","jpmorgan","compare banks","different banks","morgan stanley"],
    question:"What's different about JPMorgan vs Goldman Sachs interviews?",
    answer:"Goldman Sachs: complex valuation focus (DCF preferred), very hard, technical deep-dive format. JPMorgan: broad knowledge (valuation + strategy), hard, technical + behavioral format. Morgan Stanley: market knowledge + basics, medium-hard, mix of technical and storytelling. Rule of thumb: Goldman tests depth, JPM tests breadth, MS tests market awareness. On InterviewBanker: take general quizzes first, then study each bank's company-tagged questions, compare your scores across topics, and focus on your weakest areas." },
  { id:"bank-03", category:"LBO", keywords:["lbo question","goldman lbo","lbo interview","lbo approach"],
    question:"How do I approach an LBO interview question at Goldman Sachs?",
    answer:"Framework: 1) Ask clarifying questions. 2) Build sources & uses. 3) Project 5-year cash flows. 4) Calculate returns (IRR/MOIC). 5) Discuss sensitivities. 6) Give recommendation. Time allocation for 60 min: 5 min questions, 30 min calculations, 15 min analysis, 5 min recommendation, 5 min discussion. Goldman wants to see your thinking — explain each assumption, discuss risks, suggest improvements. Target score: 80+. Practice on InterviewBanker 10+ times, time yourself (don't exceed 35 min), and always show your work." },
  { id:"web-36", category:"Tips", keywords:["mistakes","common errors","what to avoid"],
    question:"What are the most common interview mistakes?",
    answer:"1. Not answering the question directly — start with a clear answer, then elaborate. 2. Using too many filler words (um, ah, like). 3. Speaking too fast — slow down, pause between points. 4. Incomplete technical explanations — know the full DCF/LBO walkthrough. 5. Not asking clarifying questions when needed. 6. Lack of structure — use frameworks (First, Second, Finally). Practice with the recorder to identify your patterns." },
];

// ---- Finance FAQs (from existing chatbotFAQ + extended) ----
import { FAQ_DATABASE as EXISTING_FAQS } from "@/lib/chatbotFAQ";

export const ALL_FAQS: FAQEntry[] = [...WEBSITE_FAQS, ...EXISTING_FAQS];

export const FAQ_CATEGORIES = ["All","Account","Features","Technical","Tips","Valuation","LBO","M&A","Accounting","Markets","Private Equity","Investment Banking"];

export function searchFAQs(query: string): FAQEntry | null {
  const q = query.toLowerCase();
  let best: FAQEntry | null = null;
  let bestScore = 0;

  for (const faq of ALL_FAQS) {
    let score = 0;
    for (const kw of faq.keywords) {
      if (q.includes(kw.toLowerCase())) score += 5;
    }
    const qWords = q.split(/\s+/);
    for (const w of qWords) {
      if (w.length > 3 && faq.question.toLowerCase().includes(w)) score += 2;
      if (w.length > 3 && faq.answer.toLowerCase().includes(w)) score += 1;
    }
    if (faq.question.toLowerCase().includes(q.slice(0,15))) score += 10;
    if (score > bestScore) { bestScore = score; best = faq; }
  }
  return bestScore >= 3 ? best : null;
}

export function searchByCategory(query: string, category: string): FAQEntry | null {
  const pool = category === "All" ? ALL_FAQS : ALL_FAQS.filter(f => f.category === category);
  const q = query.toLowerCase();
  let best: FAQEntry | null = null;
  let bestScore = 0;
  for (const faq of pool) {
    let score = 0;
    for (const kw of faq.keywords) {
      if (q.includes(kw.toLowerCase())) score += 5;
    }
    if (faq.question.toLowerCase().includes(q.slice(0,15))) score += 10;
    if (score > bestScore) { bestScore = score; best = faq; }
  }
  return bestScore >= 3 ? best : null;
}

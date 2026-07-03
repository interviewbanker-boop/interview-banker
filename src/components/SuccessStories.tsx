"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";

// Illustrative case studies — not verified testimonials from actual users.
// Photo fields accept real images once available; currently use initials.
export interface CaseStudy {
  id: string;
  name: string;
  initials: string;
  photoUrl: string; // Swap real image URL here when photos are available
  role: string;
  background: string;
  struggle: string;
  howTheyUsed: string;
  outcome: string;
  badge: string;
}

const stories: CaseStudy[] = [
  {
    id: "alex-chen",
    name: "Alex Chen",
    initials: "AC",
    photoUrl: "",
    role: "IBD Summer Analyst",
    background: "Junior at a semi-target university with a 3.7 GPA in Economics. No family connections in finance, first in family to attend college. Had never done a case study before junior year.",
    struggle: "Froze during technical questions — knew the DCF formula but couldn't explain it conversationally. Behavioral answers were rambling and unstructured. Failed two first-round interviews before finding InterviewBanker.",
    howTheyUsed: "Completed 50+ mock interviews across valuation, LBO, and M&A categories using the AI feedback loop. Ran through all 7 finance quizzes twice. Used the Live Coach during a real superday prep call to get real-time answer hints on a follow-up question about accretion/dilution.",
    outcome: "Received and accepted an IBD Summer Analyst offer from a top-3 bulge bracket bank after converting the superday. The interviewer specifically noted his 'structured and concise' technical explanations.",
    badge: "Bulge Bracket Offer",
  },
  {
    id: "sarah-kim",
    name: "Sarah Kim",
    initials: "SK",
    photoUrl: "",
    role: "Private Equity Associate",
    background: "2 years in investment banking at a middle-market shop. Strong modeling skills but had never done a PE case study or paper LBO in an interview setting. Targeting upper-middle-market funds.",
    struggle: "Paper LBOs crushed her — could build the model in Excel in 20 minutes but froze when asked to do it on paper with the partner watching. Got to final rounds twice but lost out both times. Was told she 'lacked investment judgment' in one rejection call.",
    howTheyUsed: "Focused exclusively on the LBO question bank (150+ questions). Used AI feedback to refine investment thesis articulation. Ran paper LBO drills daily using the mock interview timer. Completed all 6 finance knowledge quizzes, retaking them until scoring 95%+ on each.",
    outcome: "Improved technical scores by 35% over 6 weeks. Landed an associate role at a $12B AUM middle-market PE fund. The partner who hired her said her paper LBO walkthrough was 'the cleanest he'd seen from a banking candidate.'",
    badge: "35% Score Improvement",
  },
  {
    id: "michael-park",
    name: "Michael Park",
    initials: "MP",
    photoUrl: "",
    role: "Quantitative Analyst",
    background: "Master's in Financial Engineering from a top-10 program. Strong coding skills (Python, C++) but weak on behavioral interviews and market knowledge. International student needing visa sponsorship — effectively one shot to get this right.",
    struggle: "Behavioral interviews were a black box — his answers sounded rehearsed and robotic. Didn't know how to frame his technical background in a business context. Lost a dream role at a quant fund because he couldn't explain his thesis project to a non-technical partner.",
    howTheyUsed: "Used the AI Interview Assistant to record and review 40+ practice sessions, focusing exclusively on behavioral questions. Analyzed AI feedback on pacing, clarity, and structure. Built a personal 'story bank' of STAR-format answers. Used the Question Bank to drill market knowledge (rates, vol surface, Greeks).",
    outcome: "Built what he describes as 'unshakeable confidence' in interviews. Secured a quant analyst role at a top multi-strat hedge fund. His interviewer later told him his behavioral round was the strongest of the day — 'you sounded like you'd been doing this for 5 years.'",
    badge: "Confidence Breakthrough",
  },
  {
    id: "emma-wilson",
    name: "Emma Wilson",
    initials: "EW",
    photoUrl: "",
    role: "Investment Banking Analyst",
    background: "3 years in Big 4 audit (CPA qualified). Strong accounting foundation but no deal experience. Wanted to transition to IB but recruiters kept telling her it was 'too late' and she should target corporate finance instead.",
    struggle: "No M&A or valuation experience on her resume — every application was auto-rejected. Networking calls were awkward because she couldn't talk fluently about deals. Had the accounting knowledge but couldn't translate it into IB-relevant skills. Felt like she was starting from zero despite 3 years of professional experience.",
    howTheyUsed: "Started from the basics: completed every valuation, accounting, and M&A quiz. Practiced 30+ mock interviews using company-specific presets. Used the AI chatbot to ask 'stupid questions' she was too embarrassed to ask on networking calls. Tracked every application through the recruitment progress board.",
    outcome: "Transitioned from audit to an IBD analyst role at a top middle-market bank in 3 months. Her accounting background became an asset once she learned to frame it around deal relevance (QoE, NWC analysis). Now helps other accountants on the Community Forum make the same transition.",
    badge: "Career Pivot — 3 Months",
  },
  {
    id: "james-rodriguez",
    name: "James Rodriguez",
    initials: "JR",
    photoUrl: "",
    role: "Hedge Fund Analyst",
    background: "Equity research associate at a regional bank covering industrials. Strong public markets knowledge and financial modeling. Wanted to move to the buy side but had no network in the hedge fund world.",
    struggle: "Didn't know how to pitch a stock in 3 minutes — his research reports were thorough (30+ pages) but his verbal pitches were 15 minutes of rambling. Got one HF interview through a headhunter but bombed the stock pitch round. The PM told him 'I stopped listening after minute 4.'",
    howTheyUsed: "Used the mock interview tool to practice 60-second and 3-minute stock pitches. Recorded himself, reviewed AI feedback on conciseness, and iterated. Studied the Markets and Hedge Fund question banks. Used the Live Coach during a practice call where a friend role-played as a skeptical PM firing follow-up questions.",
    outcome: "Developed a crisp 3-minute pitch structure: catalyst → variant perception → risk → position sizing. Received an offer from a $5B L/S equity fund after nailing the pitch and follow-up questions. The PM said his pitch was 'refreshingly tight.'",
    badge: "Buy-Side Breakthrough",
  },
  {
    id: "priya-patel",
    name: "Priya Patel",
    initials: "PP",
    photoUrl: "",
    role: "M&A Associate",
    background: "MBA candidate at a European business school (INSEAD/LBS tier). 4 years pre-MBA in corporate development at a telecom company in India. Strong strategic thinking but weak on complex M&A modeling.",
    struggle: "Merger model interviews were brutal — couldn't build one from scratch under time pressure. Was competing against ex-bankers who could do this in their sleep. Got rejected after a technical round at a top independent advisory firm because her accretion/dilution model had a sign error.",
    howTheyUsed: "Drilled the M&A question bank (200+ questions) for 3 weeks straight. Practiced merger model construction daily using the mock interview timer set to 'Technical' mode. Used AI feedback to identify and fix recurring modeling errors. Joined a study group through the Community Forum.",
    outcome: "Fixed the modeling gaps and developed a systematic approach to merger model construction that eliminated sign errors. Received an M&A associate offer at a top independent advisory firm in London. The partner who interviewed her noted her 'unusually strong purchase price allocation knowledge.'",
    badge: "London IB Offer",
  },
  {
    id: "david-oko",
    name: "David Oko",
    initials: "DO",
    photoUrl: "",
    role: "Consulting Associate",
    background: "Engineering PhD from a top African university. Brilliant analytically but had never done a case interview. Was targeting MBB offices in Johannesburg and Dubai — highly competitive, very few slots.",
    struggle: "Case interviews were completely alien — his instinct was to dive into mathematical modeling rather than structure the problem first. Got feedback that he was 'solving problems the interviewer didn't ask.' Struggled with the 'so what?' — could calculate anything but couldn't extract the business implication.",
    howTheyUsed: "Focused on the consulting-specific question bank and behavioral prep. Used the AI Interview Assistant to practice case interview structuring — recording himself, reviewing feedback on MECE logic, and re-recording. Did 40+ practice cases covering market sizing, profitability, and M&A strategy.",
    outcome: "Developed a structured, hypothesis-driven approach to cases. His engineering background became a differentiator once he learned to present quantitative analysis in a business context. Received an associate offer from an MBB firm in Johannesburg. Now mentors other PhD candidates making the consulting transition.",
    badge: "PhD → MBB",
  },
  {
    id: "maria-santos",
    name: "Maria Santos",
    initials: "MS",
    photoUrl: "",
    role: "Leveraged Finance Analyst",
    background: "Undergraduate finance major at a non-target state school. No IB internship — spent summers working retail. Discovered investment banking in senior year and decided to pursue it despite being 'late to the game.'",
    struggle: "Everything was an uphill battle — no target school brand, no relevant internship, no network. Had never built a financial model before senior year. Was working 25 hours/week at a restaurant while studying and preparing. Every informational interview felt like an audition where she had to prove she belonged.",
    howTheyUsed: "Self-studied financial modeling from the study materials in the Resource Center. Completed every question in the valuation, LBO, and accounting categories. Used the application tracker to manage 80+ applications across MM and boutique banks. Practiced interview answers during breaks at work using the mobile-friendly web app.",
    outcome: "After 80+ applications and 12 first-round interviews, received and accepted a leveraged finance analyst offer at a strong middle-market bank. The MD who hired her said her technical preparation was 'better than most target-school candidates we see.' Now active on the Community Forum helping other non-target students.",
    badge: "Non-Target Success",
  },
];

export default function SuccessStories() {
  const [current, setCurrent] = useState(0);

  const next = useCallback(() => setCurrent(p => (p + 1) % stories.length), []);
  const prev = useCallback(() => setCurrent(p => (p - 1 + stories.length) % stories.length), []);

  // Auto-advance every 8 seconds
  useEffect(() => {
    const t = setInterval(next, 8000);
    return () => clearInterval(t);
  }, [next]);

  const visible = Array.from({ length: 3 }, (_, i) => stories[(current + i) % stories.length]);

  return (
    <section className="py-20 bg-gradient-to-br from-blue-50 via-white to-indigo-50 overflow-hidden">
      <div className="container-page">
        <div className="text-center mb-10">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest mb-2">Community Outcomes</p>
          <h2 className="text-3xl font-bold text-foreground">Success Stories from Our Community</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-sm">
            Illustrative examples of how candidates use InterviewBanker to prepare, improve, and land roles.
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground/60 italic">
            These are representative case studies based on common user journeys — not individually verified testimonials.
          </p>
        </div>

        {/* Carousel */}
        <div className="relative max-w-5xl mx-auto px-10">
          <button onClick={prev} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full border border-border bg-white flex items-center justify-center hover:bg-accent transition-colors shadow-sm" aria-label="Previous"><ChevronLeftIcon size={16} /></button>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visible.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl p-5 border border-border hover:shadow-md transition-all">
                {/* Photo slot */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                    {s.photoUrl ? (
                      <Image src={s.photoUrl} alt={s.name} width={40} height={40} className="w-full h-full rounded-full object-cover" unoptimized />
                    ) : (
                      s.initials
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground">{s.name}</div>
                    <div className="text-[10px] text-muted-foreground">{s.role}</div>
                  </div>
                </div>

                {/* Narrative */}
                <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
                  <p><span className="font-medium text-foreground">Background:</span> {s.background}</p>
                  <p><span className="font-medium text-foreground">Challenge:</span> {s.struggle}</p>
                  <p><span className="font-medium text-foreground">How they prepared:</span> {s.howTheyUsed}</p>
                  <p className="text-green-700 font-medium">{s.outcome}</p>
                </div>

                {/* Badge */}
                <div className="mt-4 pt-3 border-t border-border">
                  <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{s.badge}</span>
                </div>
              </div>
            ))}
          </div>

          <button onClick={next} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full border border-border bg-white flex items-center justify-center hover:bg-accent transition-colors shadow-sm" aria-label="Next"><ChevronRightIcon size={16} /></button>
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2 mt-6">
          {stories.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2 h-2 rounded-full transition-all ${i === current ? "bg-primary w-4" : "bg-muted hover:bg-muted-foreground/30"}`}
              aria-label={`Go to story ${i + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

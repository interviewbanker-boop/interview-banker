"use client";

import { useEffect } from "react";

const testimonials = [
  { quote: "Went from freezing on technicals to landing a BB offer. The live hints during practice calls were a game changer.", user: "alex_rivera", role: "IBD Analyst, Bulge Bracket" },
  { quote: "The question bank covered every topic my interviewers threw at me. Walked into the superday feeling genuinely prepared.", user: "dealflow", role: "M&A Associate, Elite Boutique" },
  { quote: "Used the CV templates and downloadable models to polish my materials. Got interviews at 4 of the 5 banks I applied to.", user: "quant_kid", role: "Summer Analyst, Top 3 Bank" },
  { quote: "Live Coach caught questions I would have missed and gave me the exact frameworks. My interviewer actually complimented my structure.", user: "pe_hopeful", role: "PE Analyst, Megafund" },
  { quote: "The DCF and LBO models in the resource kit were identical to what we use on the desk. Felt like I had inside knowledge.", user: "dcf_master", role: "IB Associate, Top Boutique" },
  { quote: "Applied to 30+ firms using the application tracker. The research toolkit saved me hours of googling for each company.", user: "city_boy", role: "Coverage Analyst, European Bank" },
  { quote: "Non-target school, no connections. The resume templates and AI-scored practice answers leveled the playing field. Landed a MM IB role.", user: "non_target_grind", role: "IBD Analyst, Middle Market" },
  { quote: "I was terrified of the technical portion. After 50+ practice questions with AI feedback, I scored in the 90th percentile on my superday.", user: "levfin_guru", role: "LevFin Associate, Major Bank" },
];

// Duplicate for seamless loop
const track = [...testimonials, ...testimonials];

export default function SuccessStories() {
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @keyframes marquee-left { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
      @keyframes marquee-right { 0% { transform: translateX(-50%); } 100% { transform: translateX(0); } }
      .animate-marquee-left { animation: marquee-left 40s linear infinite; width: max-content; }
      .animate-marquee-right { animation: marquee-right 40s linear infinite; width: max-content; }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  return (
    <section className="py-8 bg-muted/30 overflow-hidden">
      <p className="text-xs font-semibold text-primary uppercase tracking-wider text-center mb-4">
        From Our Community
      </p>

      {/* Row 1 — scrolling left */}
      <div className="relative mb-3">
        <div className="flex animate-marquee-left gap-3">
          {track.map((t, i) => (
            <div
              key={`l-${i}`}
              className="flex-shrink-0 w-[340px] bg-white border border-border rounded-xl p-4 hover:border-primary/20 hover:shadow-sm transition-[box-shadow,border-color] duration-200"
            >
              <div className="text-amber-500 text-[10px] mb-1.5">★★★★★</div>
              <p className="text-xs text-foreground leading-relaxed mb-2 italic">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold text-primary">
                  {t.user.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-foreground">@{t.user}</div>
                  <div className="text-[9px] text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Row 2 — scrolling right (reversed) */}
      <div className="relative">
        <div className="flex animate-marquee-right gap-3">
          {track.slice().reverse().map((t, i) => (
            <div
              key={`r-${i}`}
              className="flex-shrink-0 w-[340px] bg-white border border-border rounded-xl p-4 hover:border-primary/20 hover:shadow-sm transition-[box-shadow,border-color] duration-200"
            >
              <div className="text-amber-500 text-[10px] mb-1.5">★★★★★</div>
              <p className="text-xs text-foreground leading-relaxed mb-2 italic">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold text-primary">
                  {t.user.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-foreground">@{t.user}</div>
                  <div className="text-[9px] text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

    </section>
  );
}

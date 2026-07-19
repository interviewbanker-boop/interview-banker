"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import AIBadge from "@/components/AIBadge";
import LiveUserCounter from "@/components/LiveUserCounter";

interface HeroProps {
  tagline: string;
  subtitle: string;
  primaryCta: string;
  secondaryCta: string;
}

// ── Floating stat cards (real app stats) ────────────────────
const statCards = [
  { value: "1,000+", label: "Interview Questions", x: "left-[5%] top-[15%]", rotate: "-rotate-3", delay: "0s" },
  { value: "83", label: "CV Templates", x: "right-[6%] top-[12%]", rotate: "rotate-2", delay: "0.1s" },
  { value: "94", label: "Research Tools & Sources", x: "left-[8%] bottom-[18%]", rotate: "rotate-1", delay: "0.2s" },
  { value: "24/7", label: "AI Practice Available", x: "right-[4%] bottom-[22%]", rotate: "-rotate-2", delay: "0.15s" },
];

export default function Hero({ tagline, subtitle, primaryCta, secondaryCta }: HeroProps) {
  return (
    <section className="relative pt-28 pb-24 overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Background ambient glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-[-10%] w-[700px] h-[700px] bg-primary/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-[-5%] w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[100px]" />
        <div className="absolute top-[40%] left-[30%] w-[300px] h-[300px] bg-primary/5 rounded-full blur-[80px]" />
      </div>

      <div className="container-page relative">
        {/* ── Floating stat cards (desktop) ──────────────── */}
        <div className="hidden lg:block">
          {statCards.map(card => (
            <div
              key={card.label}
              className={`absolute ${card.x} ${card.rotate} z-10 animate-fade-in`}
              style={{ animationDelay: card.delay }}
            >
              <div className="bg-white/95 backdrop-blur-sm border border-white/20 rounded-2xl px-5 py-3.5 shadow-xl shadow-black/20 hover:shadow-2xl hover:shadow-primary/10 hover:-translate-y-0.5 transition-[box-shadow,transform] duration-300 ease-out">
                <div className="text-2xl font-extrabold text-foreground tracking-tight">{card.value}</div>
                <div className="text-[10px] text-muted-foreground font-medium mt-0.5 whitespace-nowrap">{card.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Main content ─────────────────────────────── */}
        <div className="text-center max-w-4xl mx-auto relative z-20">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight text-white leading-[1.08]">
            {tagline.split("AI-Powered")[0]}
            <span className="bg-gradient-to-r from-primary via-primary to-amber-400 bg-clip-text text-transparent">AI-Powered</span>
            {tagline.split("AI-Powered")[1]}
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-400 leading-relaxed max-w-3xl mx-auto font-medium">
            {subtitle}
          </p>

          {/* ── CTAs ────────────────────────────────────── */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/get-started"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-primary/80 text-white px-10 py-4 rounded-2xl text-base font-bold hover:opacity-90 transition-[opacity,box-shadow] duration-200 shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/40"
            >
              {primaryCta}
              <ArrowRightIcon size={18} />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 border-2 border-slate-600 text-slate-300 hover:text-white hover:border-slate-400 px-10 py-4 rounded-2xl text-base font-bold bg-transparent transition-[color,border-color] duration-200"
            >
              {secondaryCta}
            </Link>
          </div>

          {/* ── Social proof ───────────────────────────── */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-6 text-slate-400">
            <div className="flex items-center gap-2">
              <div className="flex">
                {[1,2,3,4,5].map(i => (
                  <svg key={i} className="w-4 h-4 text-amber-400 fill-amber-400" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <span className="text-sm font-medium text-slate-400">Trusted by thousands of finance candidates</span>
            </div>
            <div className="w-px h-5 bg-slate-700 hidden sm:block" />
            <div className="flex items-center gap-2">
              <LiveUserCounter />
            </div>
          </div>

          {/* ── AI Badge ────────────────────────────────── */}
          <div className="mt-8 flex justify-center">
            <AIBadge />
          </div>
        </div>
      </div>

      {/* ── Mobile stat cards (inline grid) ────────────── */}
      <div className="container-page mt-12 lg:hidden">
        <div className="grid grid-cols-2 gap-3">
          {statCards.map(card => (
            <div key={card.label} className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-3">
              <div className="text-xl font-extrabold text-white">{card.value}</div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5">{card.label}</div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.6s ease-out both;
        }
      `}</style>
    </section>
  );
}

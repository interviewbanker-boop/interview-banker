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

export default function Hero({
  tagline,
  subtitle,
  primaryCta,
  secondaryCta,
}: HeroProps) {
  return (
    <section className="relative pt-32 pb-20 overflow-hidden bg-gradient-hero">
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 right-0 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-3xl" />
      </div>

      <div className="container-page relative">
        {/* Tagline */}
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-tight">
            {tagline}
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            {subtitle}
          </p>
        </div>

        {/* CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/get-started"
            className="inline-flex items-center gap-2 bg-gradient-brand text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:opacity-90 transition-all shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:scale-105"
          >
            {primaryCta}
            <ArrowRightIcon size={18} />
          </Link>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 bg-white border-2 border-border text-foreground px-8 py-3.5 rounded-xl text-base font-semibold hover:bg-accent transition-all hover:border-primary/30"
          >
            {secondaryCta}
          </Link>
        </div>

        {/* AI Badge */}
        <div className="mt-8 flex justify-center">
          <AIBadge />
        </div>

        {/* Live User Counter */}
        <div className="mt-6 flex justify-center">
          <LiveUserCounter />
        </div>

      </div>
    </section>
  );
}

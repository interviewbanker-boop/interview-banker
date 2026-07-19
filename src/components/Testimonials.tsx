"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ChevronLeftIcon, ChevronRightIcon, CheckCircleIcon } from "@/components/icons";
import type { Testimonial } from "@/types";

interface TestimonialsProps {
  testimonials: Testimonial[];
}

export default function Testimonials({ testimonials }: TestimonialsProps) {
  const [current, setCurrent] = useState(0);
  const itemsPerView = 3;
  const totalPages = Math.ceil(testimonials.length / itemsPerView);

  const next = () => setCurrent((prev) => (prev + 1) % totalPages);
  const prev = () => setCurrent((prev) => (prev - 1 + totalPages) % totalPages);

  const visibleCards = testimonials.slice(
    current * itemsPerView,
    current * itemsPerView + itemsPerView
  );

  // Fill to exactly itemsPerView for consistent layout
  while (visibleCards.length < itemsPerView) {
    visibleCards.push(
      testimonials[visibleCards.length % testimonials.length]
    );
  }

  return (
    <section className="py-20 bg-muted/50">
      <div className="container-page">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Success Stories
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Real Stories, Real Offers
          </p>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {visibleCards.map((t, i) => (
            <div
              key={`${t.id}-${i}`}
              className="bg-white rounded-2xl p-6 border border-border hover:shadow-lg transition-shadow duration-200"
            >
              {/* Header */}
              <div className="flex items-center gap-3 mb-4">
                <Image
                  src={t.userAvatar}
                  alt={t.userName}
                  width={48}
                  height={48}
                  className="w-12 h-12 rounded-full object-cover border-2 border-border"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-foreground truncate">
                      {t.userName}
                    </span>
                    {t.verified && (
                      <span className="shrink-0 inline-flex items-center gap-0.5 text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full font-medium">
                        <CheckCircleIcon size={10} />
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Image
                      src={`https://cdn.gankinterview.cn/apps/web/_next/static/media/${t.companyLogo === "ant" ? "AntGroup" : t.companyLogo === "bytedance" ? "bytedance" : t.companyLogo}.svg`}
                      alt={t.company}
                      width={16}
                      height={16}
                      className="w-4 h-4 object-contain"
                    />
                    <span className="text-xs text-muted-foreground">
                      {t.company}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quote */}
              <blockquote className="text-sm text-muted-foreground leading-relaxed mb-4">
                &ldquo;{t.quote}&rdquo;
              </blockquote>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5">
                {t.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] bg-accent text-accent-foreground px-2 py-0.5 rounded-full font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={prev}
            className="w-10 h-10 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors"
            aria-label="Previous"
          >
            <ChevronLeftIcon size={18} />
          </button>
          <div className="flex gap-1.5">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === current
                    ? "bg-primary w-6"
                    : "bg-border hover:bg-muted-foreground/30"
                }`}
                aria-label={`Go to page ${i + 1}`}
              />
            ))}
          </div>
          <button
            onClick={next}
            className="w-10 h-10 rounded-full border border-border flex items-center justify-center hover:bg-accent transition-colors"
            aria-label="Next"
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}

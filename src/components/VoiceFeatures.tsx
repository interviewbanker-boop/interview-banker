import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { MicIcon, BrainIcon, EyeOffIcon, RefreshIcon } from "@/components/icons";
import type { FeatureCard } from "@/types";

const iconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  Mic: MicIcon,
  Brain: BrainIcon,
  EyeOff: EyeOffIcon,
  Refresh: RefreshIcon,
};

interface VoiceFeaturesProps {
  features: FeatureCard[];
}

export default function VoiceFeatures({ features }: VoiceFeaturesProps) {
  return (
    <section className="py-20 bg-muted/50">
      <div className="container-page">
        {/* Section header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Real-Time Audio Capture & AI Analysis
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Real-time speech recognition, knowledge-based personalized answers, compatible with all video conferencing platforms — zero configuration, works out of the box
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature) => {
            const Icon = iconMap[feature.icon];
            return (
              <div
                key={feature.title}
                className="bg-white rounded-2xl p-6 border border-border hover:border-primary/30 hover:shadow-lg transition-all group"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                  {Icon && (
                    <Icon size={24} />
                  )}
                </div>
                <h3 className="font-semibold text-lg text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Video demo area */}
        <div className="mt-12 max-w-4xl mx-auto">
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-black/90 border border-border shadow-2xl">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-white/60">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center">
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="white"
                    className="ml-1"
                  >
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </div>
                <p className="text-sm">Live Interview Assistant Demo Video</p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-12 text-center">
          <Link
            href="/get-started"
            className="inline-flex items-center gap-2 bg-gradient-brand text-white px-8 py-3.5 rounded-xl text-base font-semibold hover:opacity-90 transition-all shadow-lg shadow-primary/25"
          >
            Get Started — Ace Your Next Interview
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}

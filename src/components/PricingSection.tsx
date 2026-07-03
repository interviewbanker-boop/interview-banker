"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckIcon, MinusIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { PricingTier, PricingFeature } from "@/types";

interface PricingSectionProps {
  tiers: PricingTier[];
  features: PricingFeature[];
}

export default function PricingSection({ tiers, features }: PricingSectionProps) {
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const visibleFeatures = showAllFeatures ? features : features.slice(0, 10);

  return (
    <section className="py-20 bg-white">
      <div className="container-page">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Choose Your Plan
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Start free and upgrade anytime for more powerful features
          </p>
        </div>

        {/* Pricing cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-16">
          {tiers.map((tier) => (
            <div
              key={tier.key}
              className={cn(
                "relative rounded-2xl border p-8 flex flex-col",
                tier.highlighted
                  ? "border-primary bg-primary/[0.02] shadow-lg shadow-primary/10 ring-1 ring-primary"
                  : "border-border bg-white hover:border-primary/30 transition-colors"
              )}
            >
              {tier.badge && (
                <span
                  className={cn(
                    "absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-semibold px-4 py-1 rounded-full",
                    tier.highlighted
                      ? "bg-primary text-white"
                      : "bg-foreground text-background"
                  )}
                >
                  {tier.badge}
                </span>
              )}

              <div className="text-center mb-6">
                <h3 className="text-lg font-bold text-foreground">
                  {tier.name}
                </h3>
                <div className="mt-3 flex items-baseline justify-center gap-1">
                  <span className="text-4xl font-bold text-foreground">
                    €{tier.price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    /{tier.unit}
                  </span>
                </div>
                {tier.originalPrice && (
                  <div className="mt-1 text-sm text-muted-foreground">
                    <span className="line-through">€{tier.originalPrice}</span>
                    {tier.discount && (
                      <span className="ml-2 text-red-500 font-medium text-xs">
                        {tier.discount}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <Link
                href="/auth/login"
                className={cn(
                  "text-center py-3 rounded-xl font-semibold text-sm transition-all",
                  tier.highlighted
                    ? "bg-gradient-brand text-white hover:opacity-90 shadow-md"
                    : "bg-muted text-foreground hover:bg-accent"
                )}
              >
                {tier.cta}
              </Link>

              {tier.key === "pro" && (
                <p className="text-center text-xs text-muted-foreground mt-3">
                  3-Day Free Trial
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Feature comparison */}
        <div className="max-w-3xl mx-auto">
          <h3 className="text-lg font-bold text-center mb-6">Feature Comparison</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-muted-foreground">
                    Feature
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-muted-foreground">
                    Free
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-primary">
                    Pro
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-muted-foreground">
                    Premium
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleFeatures.map((f) => (
                  <tr key={f.name} className="border-b border-border text-sm">
                    <td className="py-2.5 px-4 font-medium text-foreground">
                      {f.name}
                    </td>
                    <td className="py-2.5 px-4 text-center text-muted-foreground">
                      {renderFeatureValue(f.free)}
                    </td>
                    <td className="py-2.5 px-4 text-center bg-primary/[0.02]">
                      {renderFeatureValue(f.pro)}
                    </td>
                    <td className="py-2.5 px-4 text-center text-muted-foreground">
                      {renderFeatureValue(f.flagship)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {features.length > 10 && (
            <div className="text-center mt-6">
              <button
                onClick={() => setShowAllFeatures(!showAllFeatures)}
                className="text-sm text-primary font-medium hover:underline"
              >
                {showAllFeatures ? "Collapse" : `View All ${features.length} features`}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function renderFeatureValue(value: string | boolean) {
  if (value === true) return <CheckIcon size={16} className="text-green-500 mx-auto" />;
  if (value === "—") return <MinusIcon size={16} className="text-gray-300 mx-auto" />;
  return <span className="text-xs">{value}</span>;
}

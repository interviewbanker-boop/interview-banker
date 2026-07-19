"use client";

import Link from "next/link";
import { useLocalizedPrices } from "@/hooks/useLocalizedPrices";
import { CheckIcon } from "@/components/icons";

// ── Lightweight inline price labels for server-side pages ──

/** Renders localized monthly price for a single plan (e.g. "$32.83/mo").
 *  Shows a skeleton pulse placeholder while loading. */
export function ProPriceLabel() {
  const prices = useLocalizedPrices();
  if (prices.loading) return <span className="inline-block w-20 h-4 bg-muted rounded animate-pulse-soft align-middle" />;
  return <span>{prices.pro.monthly.formatted}/mo</span>;
}

export function PremiumPriceLabel() {
  const prices = useLocalizedPrices();
  if (prices.loading) return <span className="inline-block w-20 h-4 bg-muted rounded animate-pulse-soft align-middle" />;
  return <span>{prices.premium.monthly.formatted}/mo</span>;
}

interface PlanColumn {
  name: string;
  plan: "free" | "pro" | "premium";
  features: string[];
  cta: string;
  ctaHref: string;
  highlighted?: boolean;
  badge?: string;
}

interface Props {
  freeFeatures: string[];
  proFeatures: string[];
  premiumFeatures: string[];
}

export default function LocalizedPlanPrices({ freeFeatures, proFeatures, premiumFeatures }: Props) {
  const prices = useLocalizedPrices();

  const plans: PlanColumn[] = [
    {
      name: "Free", plan: "free",
      features: freeFeatures, cta: "Start Free", ctaHref: "/auth/login",
    },
    {
      name: "Pro", plan: "pro",
      features: proFeatures, cta: "Upgrade to Pro", ctaHref: "/app/subscription",
      highlighted: true, badge: "RECOMMENDED",
    },
    {
      name: "Premium", plan: "premium",
      features: premiumFeatures, cta: "Upgrade to Premium", ctaHref: "/app/subscription",
    },
  ];

  function priceText(plan: "free" | "pro" | "premium"): string {
    if (plan === "free") return "€0";
    return prices[plan].monthly.formatted;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {plans.map((p) => (
        <div
          key={p.name}
          className={`border-2 rounded-2xl p-6 relative ${p.highlighted ? "border-primary bg-primary/[0.02]" : "border-border"}`}
        >
          {p.badge && (
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-4 py-1 rounded-full">
              {p.badge}
            </span>
          )}
          <h3 className="text-lg font-bold mb-1">{p.name}</h3>
          <p className="text-2xl font-bold mb-4">
            {prices.loading && p.plan !== "free" ? (
              <span className="inline-block w-20 h-7 bg-muted rounded animate-pulse-soft align-middle" />
            ) : (
              <>{priceText(p.plan)}<span className="text-sm text-muted-foreground font-normal">/mo</span></>
            )}
          </p>
          <ul className="space-y-2 mb-6">
            {p.features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-xs">
                <CheckIcon size={14} className={p.highlighted ? "text-primary shrink-0" : "text-green-500 shrink-0"} />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <Link
            href={p.ctaHref}
            className={`block text-center w-full py-2.5 rounded-xl text-sm font-semibold ${
              p.highlighted
                ? "bg-gradient-brand text-white hover:opacity-90 transition-opacity"
                : p.plan === "free"
                  ? "border-2 border-primary text-primary hover:bg-primary/5 transition-colors"
                  : "border-2 border-primary text-primary hover:bg-primary/5 transition-colors"
            }`}
          >
            {p.cta}
          </Link>
        </div>
      ))}
    </div>
  );
}

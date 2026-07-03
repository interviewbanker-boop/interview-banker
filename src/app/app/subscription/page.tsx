"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { CheckIcon } from "@/components/icons";
import { useAuth } from "@/lib/useAuth";
import { type PlanTier } from "@/lib/plans";
import {
  loadPaddleJs, initPaddleJs, openPaddleCheckout, getPriceId,
  PADDLE_PRICES, TRIAL_DAYS,
} from "@/lib/paddle";

// ── Audited plan features (sourced from plans.ts config, audited against what's built) ──
const PLAN_FEATURES: Record<PlanTier, { feature: string; built: boolean }[]> = {
  free: [
    { feature: "3 AI interviews/day", built: true }, { feature: "3 mock interviews/week", built: true },
    { feature: "Basic AI model", built: true }, { feature: "Job board access", built: true },
    { feature: "Question bank (1,000+)", built: true }, { feature: "7 Finance quizzes", built: true },
    { feature: "Application tracker", built: true }, { feature: "Live Coach (recorded only)", built: true },
    { feature: "Email notifications", built: true }, { feature: "Community support", built: true },
  ],
  pro: [
    { feature: "Unlimited AI interviews", built: true }, { feature: "50 mock interviews/week", built: true },
    { feature: "Advanced AI model", built: true }, { feature: "Live Coach with real-time hints", built: true },
    { feature: "Interview reminders (email)", built: true }, { feature: "Job board alerts (email)", built: true },
    { feature: "Priority email support", built: true },
    { feature: "Knowledge base (RAG hints)", built: false }, { feature: "Doc uploads (30/week)", built: false },
    { feature: "Resume optimizer", built: false }, { feature: "JD customization", built: false },
    { feature: "PDF export", built: false }, { feature: "Translation", built: false },
  ],
  premium: [
    { feature: "Everything in Pro", built: true }, { feature: "Unlimited mock interviews", built: true },
    { feature: "Premium AI model", built: true }, { feature: "10 hrs voice/month", built: true },
    { feature: "Feature request priority", built: true },
    { feature: "Full knowledge base access", built: false }, { feature: "Resume + translation", built: false },
    { feature: "30 doc uploads/week", built: false }, { feature: "Stealth mode", built: false },
    { feature: "Priority phone support", built: false },
  ],
};

const COMPARISON_FEATURES = [
  { label: "AI Model Tier", free: "Basic", pro: "Advanced", premium: "Premium" },
  { label: "AI Interviews", free: "3/day", pro: "Unlimited", premium: "Unlimited" },
  { label: "Mock Interviews", free: "3/week", pro: "50/week", premium: "Unlimited" },
  { label: "Voice Hours", free: "—", pro: "2 hrs/week", premium: "10 hrs/week" },
  { label: "Live Coach", free: "Recorded only", pro: "Real-time hints", premium: "Real-time hints" },
  { label: "Job Board", free: "✅", pro: "✅", premium: "✅" },
  { label: "Question Bank", free: "✅ 1,000+", pro: "✅ 1,000+", premium: "✅ 1,000+" },
  { label: "Finance Quizzes", free: "✅ 7 quizzes", pro: "✅ 7 quizzes", premium: "✅ 7 quizzes" },
  { label: "App Tracker", free: "✅", pro: "✅", premium: "✅" },
  { label: "Email Support", free: "Community", pro: "Priority", premium: "Priority" },
  { label: "Knowledge Base (RAG)", free: "—", pro: "⚠️ Soon", premium: "⚠️ Soon" },
  { label: "Doc Uploads", free: "—", pro: "⚠️ Soon", premium: "⚠️ Soon" },
  { label: "Resume Optimizer", free: "—", pro: "⚠️ Soon", premium: "⚠️ Soon" },
  { label: "PDF Export", free: "—", pro: "⚠️ Soon", premium: "⚠️ Soon" },
];

// ── Dev plan switcher ───────────────────────────────────
const IS_DEV = process.env.NODE_ENV === "development";
const DEV_PLAN_KEY = "ib_dev_plan_override";

function getDevPlan(): PlanTier | null {
  if (!IS_DEV) return null;
  try { return localStorage.getItem(DEV_PLAN_KEY) as PlanTier | null; } catch { return null; }
}
function setDevPlan(plan: PlanTier | null) {
  if (!IS_DEV) return;
  if (plan) localStorage.setItem(DEV_PLAN_KEY, plan);
  else localStorage.removeItem(DEV_PLAN_KEY);
}

export default function SubscriptionPage() {
  const { user } = useAuth();
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [upgradeMsg, setUpgradeMsg] = useState("");
  const [paddleReady, setPaddleReady] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [subData, setSubData] = useState<{
    plan: string; status: string; nextBilledAt: string; currency: string;
    unitPrice: string; paddleCustomerId?: string; trialEndsAt?: string; interval?: string;
  } | null>(null);
  // Dev override state
  const [devPlan, setDevPlanState] = useState<PlanTier | null>(getDevPlan);

  useEffect(() => {
    try { const raw = localStorage.getItem("ib_subscription"); if (raw) setSubData(JSON.parse(raw)); } catch {}
  }, []);

  // ── Load Paddle.js ──────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    loadPaddleJs().then(() => {
      if (cancelled) return;
      const ready = initPaddleJs((event) => {
        if (event.name === "checkout.completed") {
          setUpgradeMsg("🎉 Payment successful! Your plan is now active. Changes may take a moment to sync.");
          setTimeout(() => setUpgradeMsg(""), 8000);
        }
      });
      setPaddleReady(ready);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("checkout=success")) {
      setUpgradeMsg("🎉 Checkout complete! Your subscription is being activated…");
      const url = new URL(window.location.href);
      url.searchParams.delete("checkout");
      window.history.replaceState({}, "", url.toString());
      setTimeout(() => setUpgradeMsg(""), 6000);
    }
  }, []);

  // ── Open Paddle Checkout ────────────────────────────
  const handleUpgrade = async (plan: "pro" | "premium") => {
    setCheckoutLoading(plan);
    const priceId = getPriceId(plan, billing);
    if (paddleReady && priceId) {
      openPaddleCheckout(priceId, user?.email || "");
    } else {
      // Fallback: hosted checkout
      const res = await fetch("/api/paddle/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, period: billing, email: user?.email || "" }),
      });
      const data = await res.json();
      if (data.url) window.open(data.url, "_blank");
      else { setUpgradeMsg(`Checkout unavailable: ${data.error || "Try again"}`); setTimeout(() => setUpgradeMsg(""), 5000); }
    }
    setCheckoutLoading(null);
  };

  // ── Plan determination (real sub or dev override) ────
  const effectivePlan: PlanTier = devPlan || (subData?.plan as PlanTier) || "pro";
  const trialActive = subData?.status === "trialing";
  const trialEndsAt = subData?.trialEndsAt;

  // ── Build Current Plan label ─────────────────────────
  const currentPlanLabel = (() => {
    if (devPlan) return `${devPlan} (DEV override)`;
    if (trialActive && trialEndsAt) {
      return `${subData?.plan || "Pro"} · Trial ends ${new Date(trialEndsAt).toLocaleDateString()}`;
    }
    if (subData?.status === "canceled") return `${subData.plan} · Canceled`;
    return `${subData?.plan || "Pro"} · Active`;
  })();

  const currentPriceLabel = (() => {
    if (subData?.unitPrice) {
      const amt = (parseFloat(subData.unitPrice) / 100).toFixed(2);
      return `${amt} ${subData.currency || "EUR"}/${subData.interval || "mo"}`;
    }
    const displayPlan: "pro" | "premium" = effectivePlan === "free" ? "pro" : effectivePlan;
    const p = PADDLE_PRICES[displayPlan].monthly;
    return `€${p.amount}/${billing === "yearly" ? "yr" : "mo"}`;
  })();

  const nextBilling = (() => {
    if (trialActive && trialEndsAt) {
      const displayPlan: "pro" | "premium" = effectivePlan === "free" ? "pro" : effectivePlan;
      return `Trial ends ${new Date(trialEndsAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} · Then €${PADDLE_PRICES[displayPlan].monthly.amount}/${billing === "yearly" ? "yr" : "mo"}`;
    }
    if (subData?.nextBilledAt) {
      return `Next billing: ${new Date(subData.nextBilledAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`;
    }
    return "Next billing: Not yet synced";
  })();

  // ── Yearly savings from real Paddle prices ────────────
  const yearlySavings = {
    pro: Math.round((1 - parseFloat(PADDLE_PRICES.pro.yearly.amount) / (parseFloat(PADDLE_PRICES.pro.monthly.amount) * 12)) * 100),
    premium: Math.round((1 - parseFloat(PADDLE_PRICES.premium.yearly.amount) / (parseFloat(PADDLE_PRICES.premium.monthly.amount) * 12)) * 100),
  };

  // ── Plans to render ──────────────────────────────────
  const plans = [
    { key: "free" as const, name: "Free", price: 0, period: "month", cta: "Current Plan", features: PLAN_FEATURES.free.filter(f => f.built).map(f => f.feature) },
    {
      key: "pro" as const, name: "Pro",
      price: billing === "yearly" ? parseFloat(PADDLE_PRICES.pro.yearly.amount) : parseFloat(PADDLE_PRICES.pro.monthly.amount),
      period: billing,
      originalPrice: billing === "monthly" ? undefined : parseFloat(PADDLE_PRICES.pro.monthly.amount) * 12,
      badge: "Recommended" as string | undefined, highlighted: true,
      cta: "Upgrade to Pro",
      features: PLAN_FEATURES.pro.filter(f => f.built).map(f => f.feature),
    },
    {
      key: "premium" as const, name: "Premium",
      price: billing === "yearly" ? parseFloat(PADDLE_PRICES.premium.yearly.amount) : parseFloat(PADDLE_PRICES.premium.monthly.amount),
      period: billing,
      originalPrice: billing === "monthly" ? undefined : parseFloat(PADDLE_PRICES.premium.monthly.amount) * 12,
      badge: "Best Value" as string | undefined,
      cta: "Upgrade to Premium",
      features: PLAN_FEATURES.premium.filter(f => f.built).map(f => f.feature),
    },
  ];

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Subscription</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your plan and billing · Prices in EUR · {TRIAL_DAYS}-day trial on all paid plans
        </p>
      </div>

      {/* ── DEV Plan Switcher ──────────────────────────── */}
      {IS_DEV && (
        <div className="bg-purple-50 border-2 border-purple-300 border-dashed rounded-2xl p-4 flex items-center gap-4 flex-wrap">
          <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">🛠 DEV Plan Override</span>
          <div className="flex gap-1 bg-purple-100 rounded-lg p-1">
            {(["free", "pro", "premium"] as PlanTier[]).map(p => (
              <button
                key={p}
                onClick={() => { setDevPlan(p); setDevPlanState(p); }}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors",
                  devPlan === p ? "bg-purple-600 text-white shadow-sm" : "text-purple-700 hover:bg-purple-200"
                )}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            onClick={() => { setDevPlan(null); setDevPlanState(null); setDevPlan(null); }}
            className="text-[10px] text-purple-600 hover:underline"
          >
            Clear (use real sub)
          </button>
          <span className="text-[10px] text-purple-500 ml-auto">
            Only visible in development — never ships to production
          </span>
        </div>
      )}

      {/* ── Current Plan Banner ────────────────────────── */}
      <div className="bg-primary/5 border border-primary/20 rounded-2xl p-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-xs text-primary font-medium capitalize">{currentPlanLabel}</span>
            {devPlan && (
              <span className="text-[9px] bg-purple-200 text-purple-800 px-1.5 py-0.5 rounded-full font-bold">DEV</span>
            )}
            {trialActive && (
              <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-medium">Trial</span>
            )}
            {subData?.status === "active" && !devPlan && (
              <span className="text-[9px] bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium">Active</span>
            )}
          </div>
          <div className="text-xl font-bold">{trialActive ? "Free Trial" : currentPriceLabel}</div>
          <div className="text-sm text-muted-foreground mt-1">{nextBilling}</div>
        </div>
        <a href="#" onClick={async (e) => {
          e.preventDefault();
          if (subData?.paddleCustomerId) {
            const res = await fetch("/api/paddle/checkout?action=portal", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ customerId: subData.paddleCustomerId }),
            });
            const data = await res.json();
            if (data.url) window.open(data.url, "_blank");
            else setUpgradeMsg("Customer portal not available yet");
          } else { setUpgradeMsg("Customer portal available after first Paddle checkout"); }
          setTimeout(() => setUpgradeMsg(""), 5000);
        }} className="text-sm text-primary font-medium hover:underline">Payment Methods →</a>
      </div>

      {upgradeMsg && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-800 font-medium">{upgradeMsg}</div>
      )}

      {/* ── Monthly / Yearly Toggle ─────────────────────── */}
      <div className="flex items-center gap-2 justify-center">
        {[{ key: "monthly" as const, label: "Monthly" }, { key: "yearly" as const, label: `Yearly · Save ~${yearlySavings.pro}%` }].map(o => (
          <button key={o.key} onClick={() => setBilling(o.key)}
            className={cn("text-sm px-4 py-2 rounded-lg font-medium transition-colors", billing === o.key ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-accent")}>{o.label}</button>
        ))}
      </div>

      {/* ── Plan Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map(p => (
          <div key={p.key} className={cn("relative rounded-2xl border p-6 bg-white", p.highlighted ? "border-primary ring-1 ring-primary shadow-lg" : "border-border")}>
            {p.badge && <span className={cn("absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-semibold px-4 py-1 rounded-full", p.highlighted ? "bg-primary text-white" : "bg-foreground text-background")}>{p.badge}</span>}
            <div className="text-center mb-6">
              <h3 className="font-bold text-lg">{p.name}</h3>
              <div className="mt-2 flex items-baseline justify-center gap-1">
                <span className="text-3xl font-bold">€{p.price}</span>
                <span className="text-sm text-muted-foreground">/{p.period}</span>
              </div>
              {p.price > 0 && <div className="text-[10px] text-muted-foreground mt-0.5">+ tax · {TRIAL_DAYS}-day free trial</div>}
              {p.originalPrice && (
                <div className="text-xs text-muted-foreground mt-1">
                  <span className="line-through">€{p.originalPrice}</span>
                  <span className="ml-1 text-red-500 font-medium">Save {Math.round((1 - p.price / p.originalPrice) * 100)}%</span>
                </div>
              )}
            </div>
            <ul className="space-y-2 mb-6">
              {p.features.map(f => <li key={f} className="flex items-center gap-2 text-sm"><CheckIcon size={14} className="text-green-500 shrink-0" /><span className="text-muted-foreground">{f}</span></li>)}
            </ul>
            <button disabled={p.key === "free" || checkoutLoading === p.key}
              onClick={() => p.key !== "free" && handleUpgrade(p.key as "pro" | "premium")}
              className={cn("w-full py-2.5 rounded-xl font-semibold text-sm transition-all", p.highlighted ? "bg-gradient-brand text-white hover:opacity-90" : p.key === "free" ? "bg-muted text-muted-foreground cursor-default" : "border border-border hover:bg-accent", checkoutLoading === p.key && "opacity-50 cursor-wait")}>
              {checkoutLoading === p.key ? "Opening checkout…" : p.cta}
            </button>
          </div>
        ))}
      </div>

      {/* ── Feature Comparison Table ────────────────────── */}
      <div className="bg-white border border-border rounded-xl overflow-hidden">
        <div className="p-6 border-b border-border">
          <h3 className="font-semibold">Full Feature Comparison</h3>
          <p className="text-xs text-muted-foreground mt-1">⚠️ = Coming soon · All other features are live</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="bg-muted/30">
            {[{ label: "Feature", left: true }, { label: "Free", left: false }, { label: "Pro", left: false }, { label: "Premium", left: false }].map(h => (
              <th key={h.label} className={cn("p-3 text-xs font-semibold text-muted-foreground", h.left ? "text-left" : "text-center")}>{h.label}</th>
            ))}</tr></thead>
            <tbody>
              {COMPARISON_FEATURES.map((f, i) => (
                <tr key={f.label} className={cn("border-t border-border", i % 2 === 0 && "bg-muted/10")}>
                  <td className="p-3 font-medium">{f.label}</td>
                  <td className="p-3 text-center text-xs text-muted-foreground">{f.free}</td>
                  <td className="p-3 text-center text-xs bg-primary/[0.02]">{f.pro}</td>
                  <td className="p-3 text-center text-xs">{f.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { CheckIcon } from "@/components/icons";
import { useAuth } from "@/lib/useAuth";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { hydrateEntitlement, type HydratedSubscription } from "@/lib/entitlement-hydration";
import { type PlanTier, formatVoiceMinutes } from "@/lib/plans";
import { getPriceId, PADDLE_PRICES, TRIAL_DAYS } from "@/lib/paddle";
import { useLocalizedPrices } from "@/hooks/useLocalizedPrices";

// ── Audited plan features ──────────────────────────────────
// Voice-minute strings derive from PLANS (src/lib/plans.ts) — single source
// of truth for the monthly AI Assistant allowance (Pro 500 / Premium 1,500).
const PLAN_FEATURES: Record<PlanTier, { feature: string; built: boolean }[]> = {
  free: [
    { feature: "Question bank (1,000+)", built: true },
    { feature: "Finance quizzes", built: true },
    { feature: "Course library access", built: true },
    { feature: "CV template browser", built: true },
    { feature: "Job board access", built: true },
    { feature: "Application tracker", built: true },
    { feature: "Community forum access", built: true },
  ],
  pro: [
    { feature: `AI Assistant — ${formatVoiceMinutes("pro")} voice minutes/month`, built: true },
    { feature: "Real-time AI hints during interviews", built: true },
    { feature: "Downloadable resources (127 files)", built: true },
    { feature: "Quiz customization", built: true },
    { feature: "Resume editor & JD customization", built: true },
  ],
  premium: [
    { feature: "Everything in Pro", built: true },
    { feature: `AI Assistant — ${formatVoiceMinutes("premium")} voice minutes/month`, built: true },
    { feature: "Feature request priority", built: true },
  ],
};

const COMPARISON_FEATURES = [
  { label: "AI Assistant (voice minutes)", free: "—", pro: `${formatVoiceMinutes("pro")} min/month`, premium: `${formatVoiceMinutes("premium")} min/month` },
  { label: "Question Bank", free: "✅ 1,000+", pro: "✅ 1,000+", premium: "✅ 1,000+" },
  { label: "Finance Quizzes", free: "✅", pro: "✅", premium: "✅" },
  { label: "Quiz Customization", free: "—", pro: "✅", premium: "✅" },
  { label: "Course Library", free: "✅", pro: "✅", premium: "✅" },
  { label: "CV Templates", free: "✅ Browse", pro: "✅ Browse", premium: "✅ Browse" },
  { label: "Downloadable Resources", free: "—", pro: "✅ 127 files", premium: "✅ 127 files" },
  { label: "Favorite Questions", free: "—", pro: "✅", premium: "✅" },
  { label: "Job Board", free: "✅", pro: "✅", premium: "✅" },
  { label: "Application Tracker", free: "✅", pro: "✅", premium: "✅" },
  { label: "Community Forum", free: "✅", pro: "✅", premium: "✅" },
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
  if (plan) {
    localStorage.setItem(DEV_PLAN_KEY, plan);
    // Write a simulated subscription record so the entire app sees the plan
    const now = new Date().toISOString();
    const trialEnd = new Date(Date.now() + TRIAL_DAYS * 86400000).toISOString();
    localStorage.setItem("ib_subscription", JSON.stringify({
      plan,
      status: "trialing",
      trialEndsAt: trialEnd,
      nextBilledAt: trialEnd,
      currency: "EUR",
      unitPrice: plan === "pro" ? "2999" : "7999",
      interval: "month",
      paddleCustomerId: "dev_override",
      createdAt: now,
    }));
    // Also update gank_user for isPremium flag across the app
    try {
      const gu = JSON.parse(localStorage.getItem("gank_user") || "{}");
      gu.isPremium = plan !== "free";
      localStorage.setItem("gank_user", JSON.stringify(gu));
    } catch {}
  } else {
    localStorage.removeItem(DEV_PLAN_KEY);
    localStorage.removeItem("ib_subscription");
    try {
      const gu = JSON.parse(localStorage.getItem("gank_user") || "{}");
      gu.isPremium = false;
      localStorage.setItem("gank_user", JSON.stringify(gu));
    } catch {}
  }
  // Force page reload so all components pick up the new plan
  setTimeout(() => window.location.reload(), 200);
}

export default function SubscriptionPage() {
  const { user } = useAuth();
  const { getIdToken } = useFirebaseAuth();
  const localizedPrices = useLocalizedPrices();
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [upgradeMsg, setUpgradeMsg] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [discountCode, setDiscountCode] = useState("");
  const [discountError, setDiscountError] = useState("");
  const [discountApplied, setDiscountApplied] = useState<{ id: string; amount: string; description: string } | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [billingHistory, setBillingHistory] = useState<Array<{ id: string; amount: string; currency: string; status: string; createdAt: string; invoiceUrl: string | null }>>([]);
  const [billingLoading, setBillingLoading] = useState(false);
  // Dev override state — initialized null to avoid SSR hydration mismatch
  // (localStorage doesn't exist on the server). Loaded in useEffect below.
  const [devPlan, setDevPlanState] = useState<PlanTier | null>(null);
  const [subData, setSubData] = useState<HydratedSubscription | null>(null);

  // Load client-only state after mount (avoids SSR hydration mismatch)
  useEffect(() => {
    // Dev plan override
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDevPlanState(getDevPlan());
    // Subscription data — prefer localStorage (instant), then Firestore via API
    try { const raw = localStorage.getItem("ib_subscription"); if (raw) setSubData(JSON.parse(raw)); } catch {}
    // Hydrate fresh from Firestore webhook data (admin SDK, bypasses Firestore
    // security rules — client reads are blocked on the named DB).
    hydrateFromFirestore();
  }, []);

  // ── Firestore hydration (shared logic — src/lib/entitlement-hydration) ──
  async function hydrateFromFirestore() {
    const { subscription } = await hydrateEntitlement(getIdToken);
    if (subscription) setSubData(subscription);
  }

  // ── Handle checkout success redirect ──────────────────

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search.includes("checkout=success")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUpgradeMsg("🎉 Checkout complete! Your subscription is being activated…");
      const url = new URL(window.location.href);
      url.searchParams.delete("checkout");
      window.history.replaceState({}, "", url.toString());
      setTimeout(() => setUpgradeMsg(""), 6000);
      // Webhook delivery lags the redirect — poll Firestore for the synced
      // record so the trial/billing copy flips without a manual refresh.
      let attempts = 0;
      const poll = setInterval(() => {
        attempts += 1;
        hydrateFromFirestore();
        if (attempts >= 10) clearInterval(poll);
      }, 3000);
      return () => clearInterval(poll);
    }
  }, []);

  useEffect(() => {
    if (subData?.paddleCustomerId) {
      setBillingLoading(true);
      fetch(`/api/paddle/checkout?action=transactions`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: subData.paddleCustomerId }),
      }).then(r => r.json()).then(data => {
        if (data.transactions) setBillingHistory(data.transactions);
        setBillingLoading(false);
      }).catch(() => setBillingLoading(false));
    }
  }, [subData?.paddleCustomerId]);

  // ── Switch plan (in-app, no portal) ──────────────────
  const [switchLoading, setSwitchLoading] = useState<string | null>(null);
  const handleSwitch = async (plan: "pro" | "premium", period: "monthly" | "yearly") => {
    setSwitchLoading(`${plan}-${period}`);
    try {
      const idToken = await getIdToken().catch(() => null);
      const res = await fetch("/api/paddle/checkout?action=switch", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}) },
        body: JSON.stringify({ plan, period, paddleSubId: subData?.paddleSubId || "" }),
      });
      const data = await res.json();
      if (data.success) {
        setUpgradeMsg(`✅ Switched to ${plan} ${period}! Changes take effect immediately.`);
        setTimeout(() => { setUpgradeMsg(""); hydrateFromFirestore(); }, 2000);
      } else {
        setUpgradeMsg(`Switch failed: ${data.error || "Try again"}`);
        setTimeout(() => setUpgradeMsg(""), 5000);
      }
    } catch {
      setUpgradeMsg("Network error — please try again.");
      setTimeout(() => setUpgradeMsg(""), 5000);
    }
    setSwitchLoading(null);
  };

  // ── Open Paddle Checkout (new subscriber) ────────────
  // Always uses the API path (creates transaction via REST, returns _ptxn URL).
  // The PaddleCheckoutHandler in the root layout detects _ptxn and opens the overlay.
  const handleUpgrade = async (plan: "pro" | "premium") => {
    setCheckoutLoading(plan);
    const priceId = getPriceId(plan, billing);
    if (!priceId) {
      setUpgradeMsg(`No price configured for ${plan} ${billing}`);
      setTimeout(() => setUpgradeMsg(""), 5000);
      setCheckoutLoading(null);
      return;
    }

    console.log("[Paddle] Starting checkout:", { plan, billing, priceId, email: user?.email });

    try {
      const idToken = await getIdToken().catch(() => null);
      const res = await fetch("/api/paddle/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Auth is REQUIRED for entitlement: the server attaches
          // custom_data.user_id to the Paddle transaction from this token,
          // and the webhook handler needs that uid to update Firestore.
          // (All 3 earlier test transactions had custom_data: null because
          // this header was missing.)
          ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}),
        },
        body: JSON.stringify({
          plan, period: billing,
          email: user?.email || "",
          discountCode: discountApplied?.id || undefined,
        }),
      });
      const data = await res.json();
      if (data.url) {
        console.log("[Paddle] Checkout URL (raw):", data.url);
        // ── Optimistic entitlement write ──────────────────
        // Write the plan to localStorage BEFORE navigating to Paddle so the
        // trial user can use AI Assistant / pro features immediately after
        // checkout completes. The webhook handler will overwrite this with
        // authoritative data (paddleSubId, nextBilledAt, etc.) once it fires,
        // but we can't make the user wait for that round-trip.
        try {
          const optimisticSub = {
            plan,
            status: "trialing",
            interval: billing === "yearly" ? "year" : "month",
            currency: "EUR",
            unitPrice: "0",
            nextBilledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), // trial end ≈ 3 days
          };
          localStorage.setItem("ib_subscription", JSON.stringify(optimisticSub));
          console.log("[Paddle] Optimistic subscription written for trial:", plan);
        } catch {}
        // ── End optimistic write ──────────────────────────
        // Paddle emits https:// URLs from the Default Payment Link setting, but
        // the localhost dev server is HTTP-only. Swap the scheme via the URL API
        // — the earlier regex fix required a trailing slash and silently
        // no-opped on Paddle's real URL shape (`https://localhost:3000?_ptxn=...`).
        const u = new URL(data.url);
        if (u.protocol === "https:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) {
          u.protocol = "http:";
        }
        const checkoutUrl = u.toString();
        console.log("[Paddle] Checkout URL (fixed):", checkoutUrl);
        window.location.href = checkoutUrl;
      } else {
        setUpgradeMsg(`Checkout unavailable: ${data.error || "Try again later"}`);
        setTimeout(() => setUpgradeMsg(""), 6000);
        setCheckoutLoading(null);
      }
    } catch {
      setUpgradeMsg("Network error — please try again.");
      setTimeout(() => setUpgradeMsg(""), 5000);
      setCheckoutLoading(null);
    }
  };

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) { setDiscountError("Enter a discount code"); return; }
    setDiscountLoading(true);
    setDiscountError("");
    try {
      const res = await fetch(`/api/paddle/checkout?action=discount`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: discountCode.trim() }),
      });
      const data = await res.json();
      if (data.valid) {
        setDiscountApplied(data.discount);
        setDiscountError("");
      } else {
        setDiscountError(data.error || "Invalid discount code");
        setDiscountApplied(null);
      }
    } catch { setDiscountError("Failed to validate code"); }
    setDiscountLoading(false);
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
      // Post-trial price must reflect what was actually SUBSCRIBED (Paddle's
      // unitPrice + interval from the webhook record) — not the page's local
      // monthly/yearly toggle, which the user may have flipped since.
      const amt = subData?.unitPrice && parseFloat(subData.unitPrice) > 0
        ? `€${(parseFloat(subData.unitPrice) / 100).toFixed(2)}/${subData?.interval === "year" ? "yr" : "mo"}`
        : (() => {
            const displayPlan: "pro" | "premium" = effectivePlan === "free" ? "pro" : effectivePlan;
            return `€${PADDLE_PRICES[displayPlan].monthly.amount}/mo`;
          })();
      return `Trial ends ${new Date(trialEndsAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} · Then ${amt}`;
    }
    if (subData?.nextBilledAt) {
      return `Next billing: ${new Date(subData.nextBilledAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`;
    }
    return "Next billing: Not yet synced";
  })();

  // ── Yearly savings (base-currency calculation, same regardless of locale) ──
  const yearlySavings = {
    pro: Math.round((1 - parseFloat(PADDLE_PRICES.pro.yearly.amount) / (parseFloat(PADDLE_PRICES.pro.monthly.amount) * 12)) * 100),
    premium: Math.round((1 - parseFloat(PADDLE_PRICES.premium.yearly.amount) / (parseFloat(PADDLE_PRICES.premium.monthly.amount) * 12)) * 100),
  };

  // ── Helpers for localized price display ──────────────
  function lpMonthly(plan: "pro" | "premium"): string {
    return localizedPrices[plan].monthly.formatted;
  }
  function lpYearlyTotal(plan: "pro" | "premium"): string {
    return localizedPrices[plan].yearly.formatted;
  }
  /** Monthly equivalent of yearly price: yearly_amount / 12, formatted in locale currency */
  function lpYearlyPerMonth(plan: "pro" | "premium"): string {
    const lp = localizedPrices[plan].yearly;
    const yearly = parseFloat(lp.amount);
    if (isNaN(yearly)) return lp.formatted;
    const perMonth = yearly / 12;
    const fmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: lp.currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return fmt.format(perMonth);
  }

  // ── Plans to render ──────────────────────────────────
  const plans = [
    { key: "free" as const, name: "Free", formattedPrice: localizedPrices.loading ? "…" : "€0", period: "month", cta: "Current Plan", features: PLAN_FEATURES.free.filter(f => f.built).map(f => f.feature) },
    {
      key: "pro" as const, name: "Pro",
      formattedPrice: localizedPrices.loading ? "…" : (billing === "yearly" ? lpYearlyPerMonth("pro") : lpMonthly("pro")),
      period: billing,
      yearlyTotalFormatted: billing === "yearly" && !localizedPrices.loading ? lpYearlyTotal("pro") : undefined,
      badge: "Recommended" as string | undefined, highlighted: true,
      cta: "Upgrade to Pro",
      features: PLAN_FEATURES.pro.filter(f => f.built).map(f => f.feature),
    },
    {
      key: "premium" as const, name: "Premium",
      formattedPrice: localizedPrices.loading ? "…" : (billing === "yearly" ? lpYearlyPerMonth("premium") : lpMonthly("premium")),
      period: billing,
      yearlyTotalFormatted: billing === "yearly" && !localizedPrices.loading ? lpYearlyTotal("premium") : undefined,
      badge: "Best Value" as string | undefined,
      cta: "Upgrade to Premium",
      features: PLAN_FEATURES.premium.filter(f => f.built).map(f => f.feature),
    },
  ];

  // ── Inline switch-button for plan changes ─────────────
  function SwitchBtn({ plan, period, label, sublabel, highlight, outline }: {
    plan: "pro" | "premium"; period: "monthly" | "yearly"; label: string; sublabel: string; highlight?: boolean; outline?: boolean;
  }) {
    const loading = switchLoading === `${plan}-${period}`;
    return (
      <button
        disabled={!!switchLoading}
        onClick={() => handleSwitch(plan, period)}
        className={cn(
          "px-4 py-2.5 rounded-xl text-xs font-semibold transition-all flex flex-col items-start gap-0.5 min-w-[150px]",
          highlight ? "bg-gradient-brand text-white hover:opacity-90" :
          outline ? "border-2 border-primary/30 text-primary hover:bg-primary/5" :
          "border border-border hover:bg-accent",
          loading && "opacity-50 cursor-wait"
        )}
      >
        <span>{loading ? "Switching…" : label}</span>
        <span className={cn("text-[10px] font-normal", highlight ? "text-white/70" : "text-muted-foreground")}>{sublabel}</span>
      </button>
    );
  }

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
                  "px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all duration-200",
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
          {subData?.status === "active" && subData?.nextBilledAt && (
            <div className="text-sm text-muted-foreground mt-1">
              Current period ends: {new Date(subData.nextBilledAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </div>
          )}
          {subData?.paymentMethod?.last4 && (
            <div className="text-sm text-muted-foreground mt-1">
              Payment method: <span className="font-medium capitalize">{subData.paymentMethod.cardType || subData.paymentMethod.type}</span> •••• {subData.paymentMethod.last4}
              {subData.paymentMethod.expiryMonth ? ` · expires ${String(subData.paymentMethod.expiryMonth).padStart(2, "0")}/${subData.paymentMethod.expiryYear}` : ""}
            </div>
          )}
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
        }} className="text-sm text-primary font-medium hover:underline">Billing Portal →</a>
      </div>

      {/* ── In-app plan switch (paid users only) ────────── */}
      {!user?.isGuest && subData && (subData.plan === "pro" || subData.plan === "premium") && (subData.status === "active" || subData.status === "trialing") && (
        <div className="bg-white border border-border rounded-2xl p-5 space-y-3">
          <h3 className="font-semibold text-sm">Change Your Plan</h3>
          <div className="flex flex-wrap gap-2">
            {/* Switch plan tier */}
            {subData.plan === "pro" ? (
              <>
                <SwitchBtn plan="premium" period="monthly" label="Upgrade to Premium Monthly" sublabel={`${localizedPrices.premium.monthly.formatted}/mo`} />
                <SwitchBtn plan="premium" period="yearly" label="Upgrade to Premium Yearly" sublabel={`${localizedPrices.premium.yearly.formatted}/yr`} highlight />
              </>
            ) : (
              <>
                <SwitchBtn plan="pro" period="monthly" label="Downgrade to Pro Monthly" sublabel={`${localizedPrices.pro.monthly.formatted}/mo`} />
                <SwitchBtn plan="pro" period="yearly" label="Downgrade to Pro Yearly" sublabel={`${localizedPrices.pro.yearly.formatted}/yr`} highlight />
              </>
            )}
            {/* Switch billing interval in-place */}
            {subData.interval === "month" && (
              <SwitchBtn plan={subData.plan as "pro" | "premium"} period="yearly" label="Switch to Yearly" sublabel={`${subData.plan === "pro" ? localizedPrices.pro.yearly.formatted : localizedPrices.premium.yearly.formatted}/yr · Save ~${subData.plan === "pro" ? yearlySavings.pro : yearlySavings.premium}%`} outline />
            )}
            {subData.interval === "year" && (
              <SwitchBtn plan={subData.plan as "pro" | "premium"} period="monthly" label="Switch to Monthly" sublabel={`${subData.plan === "pro" ? localizedPrices.pro.monthly.formatted : localizedPrices.premium.monthly.formatted}/mo`} outline />
            )}
          </div>
          <p className="text-[10px] text-muted-foreground">Changes are immediate with prorated billing. You&apos;ll only pay the difference for the rest of this period.</p>
        </div>
      )}

      {upgradeMsg && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-green-800 font-medium animate-fade-up">{upgradeMsg}</div>
      )}

      {/* ── Monthly / Yearly Toggle ─────────────────────── */}
      <div className="flex items-center gap-2 justify-center">
        {[{ key: "monthly" as const, label: "Monthly" }, { key: "yearly" as const, label: `Yearly · Save ~${yearlySavings.pro}%` }].map(o => (
          <button key={o.key} onClick={() => setBilling(o.key)}
            className={cn("text-sm px-4 py-2 rounded-lg font-medium transition-all duration-200", billing === o.key ? "bg-primary text-white shadow-sm" : "bg-muted text-muted-foreground hover:bg-accent")}>{o.label}</button>
        ))}
      </div>

      {/* ── Discount Code ──────────────────────────── */}
      <div className="flex items-center gap-3 justify-center">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={discountCode}
            onChange={(e) => { setDiscountCode(e.target.value); setDiscountError(""); setDiscountApplied(null); }}
            placeholder="Discount code"
            className="border border-border rounded-lg px-3 py-2 text-sm w-48 bg-white"
            disabled={!!discountApplied}
          />
          {!discountApplied ? (
            <button onClick={handleApplyDiscount} disabled={discountLoading || !discountCode.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-border hover:bg-accent transition-colors disabled:opacity-40">
              {discountLoading ? "Checking…" : "Apply"}
            </button>
          ) : (
            <button onClick={() => { setDiscountApplied(null); setDiscountCode(""); }}
              className="px-4 py-2 rounded-lg text-sm font-medium text-red-600 border border-red-200 hover:bg-red-50 transition-colors">
              Remove
            </button>
          )}
        </div>
      </div>
      {discountApplied && (
        <div className="text-center">
          <span className="inline-block bg-green-50 border border-green-200 rounded-full px-3 py-1 text-xs font-medium text-green-700">
            ✅ {discountApplied.description} applied — you'll save {discountApplied.amount}% at checkout
          </span>
        </div>
      )}
      {discountError && (
        <div className="text-center text-xs text-red-600">{discountError}</div>
      )}

      {/* ── Plan Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map(p => (
          <div key={p.key} className={cn("relative rounded-2xl border p-6 bg-white", p.highlighted ? "border-primary ring-1 ring-primary shadow-lg" : "border-border")}>
            {p.badge && <span className={cn("absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-semibold px-4 py-1 rounded-full", p.highlighted ? "bg-primary text-white" : "bg-foreground text-background")}>{p.badge}</span>}
            <div className="text-center mb-6">
              <h3 className="font-bold text-lg">{p.name}</h3>
              <div className="mt-2 flex items-baseline justify-center gap-1">
                {localizedPrices.loading && p.key !== "free" ? (
                  <span className="inline-block w-24 h-8 bg-muted rounded-lg animate-pulse-soft" />
                ) : (
                  <span className="text-3xl font-bold">{p.formattedPrice}</span>
                )}
                <span className="text-sm text-muted-foreground">/{p.period}</span>
              </div>
              {p.key !== "free" && <div className="text-[10px] text-muted-foreground mt-0.5">+ tax · {TRIAL_DAYS}-day free trial</div>}
              {p.yearlyTotalFormatted && (
                <div className="text-xs text-muted-foreground mt-1">
                  <span className="line-through">{p.yearlyTotalFormatted}</span>
                  <span className="ml-1 text-red-500 font-medium">Save ~{yearlySavings[p.key === "pro" ? "pro" : "premium"]}%</span>
                </div>
              )}
            </div>
            <ul className="space-y-2 mb-6">
              {p.features.map(f => <li key={f} className="flex items-center gap-2 text-sm"><CheckIcon size={14} className="text-green-500 shrink-0" /><span className="text-muted-foreground">{f}</span></li>)}
            </ul>
            {(() => {
              // Block duplicate checkouts: if user already has a paid plan (active
              // or trialing Pro/Premium), don't let them create another subscription.
              // Direct them to the customer portal instead — upgrades and billing
              // management happen through Paddle, not by stacking subscriptions.
              const alreadyPaid = subData && (subData.plan === "pro" || subData.plan === "premium")
                && (subData.status === "active" || subData.status === "trialing");
              const isCurrentPlan = p.key === subData?.plan && (subData?.status === "active" || subData?.status === "trialing");
              const disabled = p.key === "free" || checkoutLoading === p.key || !!alreadyPaid;
              return (
                <button
                  disabled={disabled}
                  onClick={() => {
                    if (p.key === "free") return;
                    if (alreadyPaid) {
                      // Already subscribed — open customer portal instead
                      if (subData?.paddleCustomerId) {
                        fetch("/api/paddle/checkout?action=portal", {
                          method: "POST", headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ customerId: subData.paddleCustomerId }),
                        }).then(r => r.json()).then(d => { if (d.url) window.open(d.url, "_blank"); });
                      }
                      return;
                    }
                    handleUpgrade(p.key as "pro" | "premium");
                  }}
                  className={cn("w-full py-2.5 rounded-xl font-semibold text-sm transition-all",
                    p.highlighted && !alreadyPaid ? "bg-gradient-brand text-white hover:opacity-90" : "",
                    p.key === "free" ? "bg-muted text-muted-foreground cursor-default" : "",
                    alreadyPaid && !isCurrentPlan ? "border border-green-300 bg-green-50 text-green-700" : "",
                    alreadyPaid && isCurrentPlan ? "border border-primary/30 bg-primary/5 text-primary" : "",
                    !alreadyPaid && !p.highlighted && p.key !== "free" ? "border border-border hover:bg-accent" : "",
                    checkoutLoading === p.key && "opacity-50 cursor-wait")}
                >
                  {checkoutLoading === p.key ? "Opening checkout…"
                    : alreadyPaid && isCurrentPlan ? "Current Plan"
                    : alreadyPaid ? "Manage Subscription →"
                    : p.cta}
                </button>
              );
            })()}
          </div>
        ))}
      </div>

      {/* ── Feature Comparison Table ────────────────────── */}
      <div className="bg-white border border-border rounded-xl overflow-hidden">
        <div className="p-6 border-b border-border">
          <h3 className="font-semibold">Full Feature Comparison</h3>
          <p className="text-xs text-muted-foreground mt-1">All features listed below are live and available now</p>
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

      {/* ── Billing History ────────────────────────── */}
      {subData?.paddleCustomerId && (
        <div className="bg-white border border-border rounded-xl overflow-hidden">
          <div className="p-6 border-b border-border">
            <h3 className="font-semibold">Billing History</h3>
            <p className="text-xs text-muted-foreground mt-1">Invoices and receipts issued by Paddle</p>
          </div>
          {billingLoading ? (
            <div className="p-6 text-center text-sm text-muted-foreground">Loading…</div>
          ) : billingHistory.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">No transactions yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm"><thead><tr className="bg-muted/30">
                <th className="p-3 text-xs font-semibold text-muted-foreground text-left">Date</th>
                <th className="p-3 text-xs font-semibold text-muted-foreground text-left">Amount</th>
                <th className="p-3 text-xs font-semibold text-muted-foreground text-left">Status</th>
                <th className="p-3 text-xs font-semibold text-muted-foreground text-right">Invoice</th>
              </tr></thead>
              <tbody>{billingHistory.map((txn, i) => (
                <tr key={txn.id} className={i % 2 === 0 ? "bg-muted/10" : ""}>
                  <td className="p-3 text-xs">{new Date(txn.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</td>
                  <td className="p-3 text-xs font-medium">{(parseFloat(txn.amount) / 100).toFixed(2)} {txn.currency}</td>
                  <td className="p-3 text-xs"><span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full text-[10px] font-medium capitalize">{txn.status}</span></td>
                  <td className="p-3 text-xs text-right">{txn.invoiceUrl ? <a href={txn.invoiceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">View Invoice →</a> : <span className="text-muted-foreground">—</span>}</td>
                </tr>
              ))}</tbody></table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

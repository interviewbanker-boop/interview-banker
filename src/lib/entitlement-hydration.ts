// ── Entitlement Hydration (shared) ─────────────────────────────
// Post-checkout pattern: after a payment, the webhook needs time to
// reach Firestore. This module provides ONE hydration function used by
// every page that needs fresh plan/entitlement state — kept here so no
// feature builds a competing entitlement cache that can drift.
//
// Call sites:
//   - Subscription page: on mount + polling after checkout=success
//   - DownloadableResources: "Refresh subscription status" button
//     (free users who just upgraded)
//   - Any component that reads ib_subscription from localStorage
//     and may be stale immediately after a checkout.

const SUB_LS_KEY = "ib_subscription";

export interface HydratedSubscription {
  plan: string;
  status: string;
  nextBilledAt: string;
  currency: string;
  unitPrice: string;
  paddleCustomerId?: string;
  paddleSubId?: string;
  trialEndsAt?: string;
  interval?: string;
  paymentMethod?: {
    type?: string;
    cardType?: string;
    last4?: string;
    expiryMonth?: number;
    expiryYear?: number;
  };
}

export async function hydrateEntitlement(
  getIdToken: () => Promise<string | null>,
): Promise<{ subscription: HydratedSubscription | null; subscriptionTier: string }> {
  try {
    const tok = await getIdToken().catch(() => null);
    if (!tok) return { subscription: null, subscriptionTier: "free" };
    const res = await fetch("/api/paddle/checkout?action=subscription", {
      headers: { Authorization: `Bearer ${tok}` },
    });
    if (!res.ok) return { subscription: null, subscriptionTier: "free" };
    const data = await res.json();
    if (!data.subscription) return { subscription: null, subscriptionTier: data.subscriptionTier || "free" };
    const sub = data.subscription as HydratedSubscription & object;
    const merged: HydratedSubscription = {
      plan: sub.plan || data.subscriptionTier || "free",
      status: sub.status || "",
      nextBilledAt: sub.nextBilledAt || "",
      currency: sub.currency || "EUR",
      unitPrice: sub.unitPrice || "0",
      paddleCustomerId: sub.paddleCustomerId || data.paddleCustomerId || undefined,
      paddleSubId: sub.paddleSubId || undefined,
      trialEndsAt: sub.trialEndsAt || undefined,
      interval: sub.interval || "month",
      paymentMethod: sub.paymentMethod || data.paymentMethod || undefined,
    };
    try { localStorage.setItem(SUB_LS_KEY, JSON.stringify(merged)); } catch {}
    return { subscription: merged, subscriptionTier: data.subscriptionTier || "free" };
  } catch {
    return { subscription: null, subscriptionTier: "free" };
  }
}

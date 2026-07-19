// ============================================================
// InterviewBanker — Paddle Billing Service
// Uses Paddle REST API directly (no SDK dependency required).
// https://developer.paddle.com/api-reference/overview
// ============================================================

const PADDLE_API = "https://api.paddle.com";
const PADDLE_SANDBOX = "https://sandbox-api.paddle.com";

export interface SubscriptionRecord {
  paddleSubId: string;
  paddleCustomerId: string;
  plan: "pro" | "premium";
  status: "active" | "trialing" | "past_due" | "paused" | "canceled";
  priceId: string;
  currency: string;
  unitPrice: string;
  nextBilledAt: string;
  createdAt: string;
  updatedAt: string;
  cancelAt: string | null;
}

// ── Price IDs from env ────────────────────────────────────
// Must use STATIC dot-notation for NEXT_PUBLIC_ vars — Next.js only inlines
// process.env.NEXT_PUBLIC_FOO at build time, NOT process.env["NEXT_PUBLIC_" + key].
export function getPriceId(plan: "pro" | "premium", period: "monthly" | "yearly"): string {
  if (plan === "pro") {
    if (period === "monthly") return process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY || process.env.PADDLE_PRICE_PRO_MONTHLY || "";
    if (period === "yearly") return process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_YEARLY || process.env.PADDLE_PRICE_PRO_YEARLY || "";
  }
  if (plan === "premium") {
    if (period === "monthly") return process.env.NEXT_PUBLIC_PADDLE_PRICE_PREMIUM_MONTHLY || process.env.PADDLE_PRICE_PREMIUM_MONTHLY || "";
    if (period === "yearly") return process.env.NEXT_PUBLIC_PADDLE_PRICE_PREMIUM_YEARLY || process.env.PADDLE_PRICE_PREMIUM_YEARLY || "";
  }
  return "";
}

// ── Real price metadata (from Paddle — single source of truth) ──
// These match what's configured in Paddle Dashboard for the Price IDs above.
export const PADDLE_PRICES = {
  pro: {
    monthly: { id: () => process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY || process.env.PADDLE_PRICE_PRO_MONTHLY || "", amount: "29.99", currency: "EUR" },
    yearly:  { id: () => process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_YEARLY || process.env.PADDLE_PRICE_PRO_YEARLY || "", amount: "287.99", currency: "EUR" },
  },
  premium: {
    monthly: { id: () => process.env.NEXT_PUBLIC_PADDLE_PRICE_PREMIUM_MONTHLY || process.env.PADDLE_PRICE_PREMIUM_MONTHLY || "", amount: "79.99", currency: "EUR" },
    yearly:  { id: () => process.env.NEXT_PUBLIC_PADDLE_PRICE_PREMIUM_YEARLY || process.env.PADDLE_PRICE_PREMIUM_YEARLY || "", amount: "767.99", currency: "EUR" },
  },
} as const;

/** Products include a 1-day trial per Paddle config. Duration in days. */
export const TRIAL_DAYS = 1;

/** Reverse-map a Paddle price ID to our plan tier.
 *  Real price IDs are opaque ULIDs (pri_01kxc...) — they never contain the
 *  words "pro"/"premium", so substring matching CANNOT work. Compare against
 *  the configured IDs instead. Defaults to "pro" only when the ID is unknown. */
export function planFromPriceId(priceId: string): "pro" | "premium" {
  const premiumIds = [
    process.env.NEXT_PUBLIC_PADDLE_PRICE_PREMIUM_MONTHLY || process.env.PADDLE_PRICE_PREMIUM_MONTHLY,
    process.env.NEXT_PUBLIC_PADDLE_PRICE_PREMIUM_YEARLY || process.env.PADDLE_PRICE_PREMIUM_YEARLY,
  ].filter(Boolean);
  if (priceId && premiumIds.includes(priceId)) return "premium";
  const proIds = [
    process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_MONTHLY || process.env.PADDLE_PRICE_PRO_MONTHLY,
    process.env.NEXT_PUBLIC_PADDLE_PRICE_PRO_YEARLY || process.env.PADDLE_PRICE_PRO_YEARLY,
  ].filter(Boolean);
  if (priceId && proIds.includes(priceId)) return "pro";
  console.warn(`[Paddle] planFromPriceId: unknown price id "${priceId}" — defaulting to pro`);
  return "pro";
}

export function getPaddleApiBase(): string {
  // Auto-detect from API key prefix first: pdl_live_ → live, pdl_sdbx_/pdl_test_ → sandbox
  const key = process.env.PADDLE_API_KEY || "";
  if (key.startsWith("pdl_sdbx_")) return PADDLE_SANDBOX;
  if (key.startsWith("pdl_live_")) return PADDLE_API;
  else if (key.startsWith("pdl_test_")) return PADDLE_SANDBOX;
  // Explicit env override as fallback
  if (process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production") return PADDLE_API;
  return PADDLE_SANDBOX;
}

function getApiKey(): string {
  return process.env.PADDLE_API_KEY || "";
}

function getClientToken(): string {
  return process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN || "";
}

// ── Server-side: Fetch price details from Paddle ──────────
export interface PaddlePrice {
  id: string;
  name: string;
  unitPrice: { amount: string; currencyCode: string };
  billingCycle: { interval: string; frequency: number };
  status: string;
}

export async function fetchPrices(): Promise<PaddlePrice[]> {
  const apiKey = getApiKey();
  if (!apiKey) return [];
  try {
    const base = getPaddleApiBase();
    const res = await fetch(`${base}/prices?status=active`, {
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.data || []) as PaddlePrice[];
  } catch { return []; }
}

/** Get a single price by ID */
export async function fetchPrice(priceId: string): Promise<PaddlePrice | null> {
  const apiKey = getApiKey();
  if (!apiKey || !priceId) return null;
  try {
    const base = getPaddleApiBase();
    const res = await fetch(`${base}/prices/${priceId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.data || null) as PaddlePrice | null;
  } catch { return null; }
}

// ── Server-side: Create a checkout session ────────────────
export async function createCheckout(params: {
  priceId: string;
  customerEmail: string;
  successUrl: string;
  userId?: string;
  discountCode?: string;
}): Promise<{ url: string | null; error?: string; transactionId?: string }> {
  const apiKey = getApiKey();
  if (!apiKey) return { url: null, error: "Paddle API key not configured" };
  try {
    const base = getPaddleApiBase();
    const res = await fetch(`${base}/transactions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ price_id: params.priceId, quantity: 1 }],
        customer: { email: params.customerEmail },
        ...(params.userId ? { custom_data: { user_id: params.userId } } : {}),
        ...(params.discountCode ? { discount_id: params.discountCode } : {}),
        checkout: {
          success_url: params.successUrl,
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json();
    if (!res.ok) return { url: null, error: (data.error?.detail || data.error?.message || "Checkout failed") };
    return { url: data.data?.checkout?.url || null, transactionId: data.data?.id as string | undefined };
  } catch (e) {
    return { url: null, error: e instanceof Error ? e.message : "Network error" };
  }
}

// ── Server-side: Validate a discount code ──────────────────
export async function validateDiscountCode(code: string): Promise<{ valid: boolean; discount?: { id: string; amount: string; description: string }; error?: string }> {
  const apiKey = getApiKey();
  if (!apiKey || !code) return { valid: false, error: "Missing API key or code" };
  try {
    const base = getPaddleApiBase();
    const res = await fetch(`${base}/discounts?code=${encodeURIComponent(code)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { valid: false, error: "Invalid discount code" };
    const data = await res.json();
    const discount = data.data?.[0];
    if (!discount) return { valid: false, error: "Discount code not found" };
    return { valid: true, discount: { id: discount.id, amount: discount.amount, description: discount.description || `${discount.amount}% off` } };
  } catch (e) {
    return { valid: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

// ── Server-side: Get customer portal URL ──────────────────
export async function getCustomerPortalUrl(customerId: string): Promise<string | null> {
  const apiKey = getApiKey();
  if (!apiKey || !customerId) return null;
  try {
    const base = getPaddleApiBase();
    const res = await fetch(`${base}/customers/${customerId}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data?.management_urls?.general || null;
  } catch { return null; }
}

// ── Server-side: Sync subscription from webhook to DB ─────
export async function syncSubscriptionToDB(
  sub: SubscriptionRecord,
  uid: string
): Promise<boolean> {
  try {
    const { firebase, ensureFirebase } = await import("@/lib/firebase");
    const ok = await ensureFirebase();
    if (!ok) {
      // Fallback: localStorage
      if (typeof window !== "undefined") {
        localStorage.setItem("ib_subscription", JSON.stringify(sub));
      }
      return false;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = firebase.db as any;
    if (!db) return false;
    const { doc, setDoc } = await import("firebase/firestore");
    const userRef = doc(db, "users", uid);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (setDoc as any)(userRef, { subscription: sub, updatedAt: new Date().toISOString() }, { merge: true });
    return true;
  } catch { return false; }
}

// ── Server-side: Fetch transactions for a customer ─────────
// Single source of truth for billing history: the LIVE Paddle Transactions
// API (not webhook-stored copies — those miss anything sent while webhook
// delivery was down). Sorted newest-first, capped at 20 (Paddle paginates
// beyond that; the UI shows the most recent page).
export async function getTransactionsForCustomer(customerId: string): Promise<Array<{ id: string; amount: string; currency: string; status: string; createdAt: string; invoiceUrl: string | null }>> {
  const apiKey = getApiKey();
  if (!apiKey || !customerId) return [];
  try {
    const base = getPaddleApiBase();
    const res = await fetch(`${base}/transactions?customer_id=${encodeURIComponent(customerId)}&status=completed&order_by=created_at[DESC]&per_page=20`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.data || []).map((txn: Record<string, unknown>) => ({
      id: String(txn.id || ""),
      amount: String(((txn.details as Record<string, unknown>)?.totals as Record<string, unknown>)?.total || "0"),
      currency: String(((txn.details as Record<string, unknown>)?.totals as Record<string, unknown>)?.currency_code || "EUR"),
      status: String(txn.status || ""),
      createdAt: String(txn.created_at || ""),
      invoiceUrl: (txn.invoice_url as string) || null,
    }));
  } catch { return []; }
}

// ── Client-side: Load Paddle.js ──────────────────────────
let paddleScriptLoaded = false;
let paddleScriptPromise: Promise<void> | null = null;

export function loadPaddleJs(): Promise<void> {
  if (paddleScriptLoaded) return Promise.resolve();
  if (paddleScriptPromise) return paddleScriptPromise;
  paddleScriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.async = true;
    script.onload = () => { paddleScriptLoaded = true; resolve(); };
    script.onerror = () => { paddleScriptPromise = null; resolve(); }; // Resolve anyway to prevent blocking
    document.head.appendChild(script);
  });
  return paddleScriptPromise;
}

interface PaddlePricePreviewItem {
  priceId: string; quantity: number;
}
interface PaddlePricePreviewLineItem {
  priceId: string; quantity: number;
  totals: { subtotal: string; discount: string; tax: string; total: string };
  formattedTotals: { subtotal: string; discount: string; tax: string; total: string };
  unitTotals: { subtotal: string; discount: string; tax: string; total: string };
  formattedUnitTotals: { subtotal: string; discount: string; tax: string; total: string };
}
interface PaddlePricePreviewResult {
  data: {
    currencyCode: string;
    totals: { subtotal: string; discount: string; tax: string; total: string };
    formattedTotals: { subtotal: string; discount: string; tax: string; total: string };
    unitTotals: { subtotal: string; discount: string; tax: string; total: string };
    formattedUnitTotals: { subtotal: string; discount: string; tax: string; total: string };
    lineItems: PaddlePricePreviewLineItem[];
  };
}
declare global { interface Window { Paddle?: { Environment: { set: (env: string) => void }; Initialize: (opts: { token: string; checkout?: { settings?: { displayMode?: string; theme?: string; locale?: string; allowLogout?: boolean; }; }; eventCallback?: (event: { name: string; data?: { transaction_id?: string; subscription_id?: string; customer_id?: string }; }) => void }) => void; Checkout: { open: (opts: { items: Array<{ priceId: string; quantity: number }>; customer?: { email: string }; settings?: { successUrl?: string }; customData?: { user_id?: string } }) => void }; PricePreview: (request: { items: PaddlePricePreviewItem[] }) => Promise<PaddlePricePreviewResult>; }; } }

/** Initialize Paddle.js on the client. Call once after the script loads. */
export function initPaddleJs(
  eventCallback?: (event: { name: string; data?: Record<string, unknown> }) => void
): boolean {
  if (typeof window === "undefined" || !window.Paddle) {
    console.warn("[Paddle] window.Paddle not available — is paddle.js loaded?");
    return false;
  }
  const token = getClientToken();
  if (!token) {
    console.warn("[Paddle] No client token configured — set NEXT_PUBLIC_PADDLE_CLIENT_TOKEN");
    return false;
  }
  const env = process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT || "sandbox";
  try {
    window.Paddle.Environment.set(env);
    window.Paddle.Initialize({
      token,
      checkout: {
        settings: {
          displayMode: "overlay",
          theme: "light",
          locale: "en",
          allowLogout: false,
        },
      },
      eventCallback: eventCallback || (() => {}),
    });
    console.log("[Paddle] Initialized successfully in", env, "mode");
    return true;
  } catch (e) {
    console.error("[Paddle] Initialize failed:", e instanceof Error ? e.message : e);
    return false;
  }
}

/** Open Paddle Checkout for a given price with optional discount */
export function openPaddleCheckout(priceId: string, email: string, discountId?: string): boolean {
  if (typeof window === "undefined" || !window.Paddle) return false;
  const opts: Record<string, unknown> = {
    items: [{ priceId, quantity: 1 }],
    customer: { email },
    settings: { successUrl: `${window.location.origin}/app/subscription?checkout=success` },
  };
  if (discountId) { opts.discountId = discountId; }
  window.Paddle.Checkout.open(opts as Parameters<typeof window.Paddle.Checkout.open>[0]);
  return true;
}

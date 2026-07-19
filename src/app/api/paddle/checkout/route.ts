// POST /api/paddle/checkout — Create a Paddle checkout session (server-side)
// POST /api/paddle/checkout?action=prices — Fetch active prices from Paddle
// POST /api/paddle/checkout?action=portal — Get customer portal URL
// GET  /api/paddle/checkout?action=subscription — Fetch the signed-in user's
//   webhook-synced subscription record from Firestore (admin SDK — client
//   reads are blocked by undeployed security rules on the named DB).

import { NextRequest, NextResponse } from "next/server";
import { createCheckout, fetchPrices, fetchPrice, getCustomerPortalUrl, getPriceId, validateDiscountCode } from "@/lib/paddle";
import { getAuthFromRequest } from "@/lib/auth-guard";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "";

  // ── Fetch subscription from Firestore ──────────────────
  if (action === "subscription") {
    const user = await getAuthFromRequest(request);
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    try {
      const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
      await ensureAdmin();
      const db = getAdminDb();
      if (!db) return NextResponse.json({ subscription: null });
      const snap = await db.collection("users").doc(user.uid).get();
      const d = snap.exists ? snap.data() || {} : {};
      return NextResponse.json({
        subscription: d.subscription || null,
        subscriptionTier: d.subscriptionTier || "free",
        paymentMethod: d.paymentMethod || null,
        paddleCustomerId: d.paddleCustomerId || null,
      });
    } catch (e) {
      console.error("[Paddle] subscription fetch failed:", e);
      return NextResponse.json({ subscription: null }, { status: 500 });
    }
  }

  // ── Localized price preview (no auth required) ─────────
  if (action === "localized-prices") {
    try {
      const apiKey = process.env.PADDLE_API_KEY || "";
      const base = apiKey.startsWith("pdl_sdbx_") ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";

      // Derive client IP for location-based pricing
      const forwarded = request.headers.get("x-forwarded-for");
      const clientIp = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "0.0.0.0";

      const priceIds = [
        process.env.PADDLE_PRICE_PRO_MONTHLY,
        process.env.PADDLE_PRICE_PRO_YEARLY,
        process.env.PADDLE_PRICE_PREMIUM_MONTHLY,
        process.env.PADDLE_PRICE_PREMIUM_YEARLY,
      ].filter(Boolean) as string[];

      const body: Record<string, unknown> = {
        items: priceIds.map((id) => ({ price_id: id, quantity: 1 })),
      };
      if (clientIp && clientIp !== "0.0.0.0" && clientIp !== "127.0.0.1" && clientIp !== "::1") {
        body.customer_ip_address = clientIp;
      }

      const res = await fetch(`${base}/pricing-preview`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("[Paddle] pricing-preview failed:", res.status, JSON.stringify(data));
        return NextResponse.json({ error: data.error?.detail || "Price preview failed" }, { status: res.status });
      }

      // Build a simplified response: { priceId → { formatted, currencyCode } }
      const priceMap: Record<string, { formatted: string; currencyCode: string; amount: string }> = {};
      const items = (data.data?.details?.line_items || []) as Array<{
        price?: { id?: string };
        formatted_unit_totals?: { total?: string };
        unit_totals?: { total?: string };
      }>;
      const currencyCode: string = data.data?.currency_code || "EUR";

      for (const item of items) {
        const pid = item.price?.id;
        if (!pid) continue;
        priceMap[pid] = {
          formatted: item.formatted_unit_totals?.total || "",
          currencyCode,
          amount: item.unit_totals?.total || "0",
        };
      }

      return NextResponse.json({ prices: priceMap, currencyCode, clientIpUsed: clientIp });
    } catch (e) {
      console.error("[Paddle] localized-prices error:", e);
      return NextResponse.json({ error: "Localized price fetch failed" }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "checkout";

  // ── Fetch active prices ──────────────────────────────
  if (action === "prices") {
    try {
      const prices = await fetchPrices();
      // Also fetch individual configured price IDs for monthly/yearly comparison
      const priceIds = [
        process.env.PADDLE_PRICE_PRO_MONTHLY,
        process.env.PADDLE_PRICE_PRO_YEARLY,
        process.env.PADDLE_PRICE_PREMIUM_MONTHLY,
        process.env.PADDLE_PRICE_PREMIUM_YEARLY,
      ].filter(Boolean) as string[];

      const details: Record<string, unknown> = {};
      for (const id of priceIds) {
        const detail = await fetchPrice(id);
        if (detail) details[id] = detail;
      }

      return NextResponse.json({ prices, details });
    } catch {
      return NextResponse.json({ error: "Failed to fetch prices" }, { status: 500 });
    }
  }

  // ── Customer portal ─────────────────────────────────
  if (action === "portal") {
    const body = await request.json().catch(() => ({}));
    const customerId = body.customerId || "";
    if (!customerId) return NextResponse.json({ error: "Missing customerId" }, { status: 400 });
    const url = await getCustomerPortalUrl(customerId);
    return NextResponse.json({ url });
  }

  // ── Switch plan (in-app, no portal) ────────────────────
  if (action === "switch") {
    const user = await getAuthFromRequest(request);
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const { plan, period, paddleSubId: clientSubId } = body as { plan?: string; period?: string; paddleSubId?: string };
    if (!plan || !period) {
      console.error("[switch] Missing plan or period:", { plan, period });
      return NextResponse.json({ error: "Missing plan or period" }, { status: 400 });
    }
    const priceId = getPriceId(plan as "pro" | "premium", period as "monthly" | "yearly");
    if (!priceId) {
      console.error("[switch] No price configured for:", { plan, period });
      return NextResponse.json({ error: `No price configured for ${plan} ${period}` }, { status: 400 });
    }

    try {
      const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
      await ensureAdmin();
      const db = getAdminDb();
      if (!db) return NextResponse.json({ error: "Database unavailable" }, { status: 500 });
      const snap = await db.collection("users").doc(user.uid).get();
      const docData = snap.exists ? snap.data() || {} : {};
      const sub = docData.subscription as Record<string, unknown> | null;
      // Use Firestore paddleSubId first; fall back to client-provided value
      let paddleSubId = (sub?.paddleSubId as string) || (clientSubId as string) || "";
      console.log("[switch] Firestore doc for", user.uid, ":", JSON.stringify({ exists: snap.exists, subscription: docData.subscription ? "present" : "missing", paddleSubId: paddleSubId ? "found" : "missing" }));
      if (!paddleSubId) {
        console.error("[switch] No paddleSubId — Firestore:", !!sub?.paddleSubId, "client:", !!clientSubId);
        return NextResponse.json({ error: "No active subscription found — webhook may not have synced yet" }, { status: 400 });
      }

      const apiKey = process.env.PADDLE_API_KEY || "";
      const base = apiKey.startsWith("pdl_sdbx_") ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";
      console.log("[switch] PATCH", `${base}/subscriptions/${paddleSubId}`, "priceId:", priceId);
      const res = await fetch(`${base}/subscriptions/${paddleSubId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ price_id: priceId, quantity: 1 }],
          proration_billing_mode: "prorated_immediately",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("[switch] Paddle PATCH failed:", res.status, JSON.stringify(data));
        return NextResponse.json({ error: data.error?.detail || data.error?.message || `Paddle API error (${res.status})` }, { status: res.status });
      }
      return NextResponse.json({
        success: true,
        newPriceId: priceId,
        plan,
        period,
        nextBilledAt: data.data?.next_billed_at || data.data?.current_billing_period?.ends_at || null,
      });
    } catch (e) {
      console.error("[switch] Unexpected error:", e);
      return NextResponse.json({ error: e instanceof Error ? e.message : "Switch failed" }, { status: 500 });
    }
  }

  // ── Validate discount code ────────────────────────────
  if (action === "discount") {
    const body = await request.json().catch(() => ({}));
    const code = body.code || "";
    if (!code) return NextResponse.json({ valid: false, error: "Missing code" }, { status: 400 });
    const result = await validateDiscountCode(code);
    return NextResponse.json(result);
  }

  // ── Fetch customer transactions ────────────────────────
  if (action === "transactions") {
    const body = await request.json().catch(() => ({}));
    const customerId = body.customerId || "";
    if (!customerId) return NextResponse.json({ error: "Missing customerId" }, { status: 400 });
    try {
      const { getTransactionsForCustomer } = await import("@/lib/paddle");
      const transactions = await getTransactionsForCustomer(customerId);
      return NextResponse.json({ transactions });
    } catch {
      return NextResponse.json({ transactions: [] });
    }
  }

  // ── Create checkout session ──────────────────────────
  const body = await request.json().catch(() => ({}));
  const { plan, period, email, discountCode } = body as { plan?: string; period?: string; email?: string; discountCode?: string };

  if (!plan || !period || !email) {
    return NextResponse.json({ error: "Missing plan, period, or email" }, { status: 400 });
  }

  const priceId = getPriceId(plan as "pro" | "premium", period as "monthly" | "yearly");
  if (!priceId) {
    return NextResponse.json({ error: `No price ID configured for ${plan} ${period}` }, { status: 400 });
  }

  // Try to get the authenticated user for custom_data
  let userId: string | undefined;
  try {
    const user = await getAuthFromRequest(request);
    if (user) userId = user.uid;
  } catch { /* proceed without userId */ }

  const successUrl = `${process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin}/app/subscription?checkout=success`;
  const result = await createCheckout({ priceId, customerEmail: email, successUrl, userId, discountCode });
  return NextResponse.json({
    url: result.url || null,
    transactionId: result.transactionId || null,
    error: result.error || null,
  });
}

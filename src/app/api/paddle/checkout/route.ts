// POST /api/paddle/checkout — Create a Paddle checkout session (server-side)
// POST /api/paddle/checkout?action=prices — Fetch active prices from Paddle
// POST /api/paddle/checkout?action=portal — Get customer portal URL

import { NextRequest, NextResponse } from "next/server";
import { createCheckout, fetchPrices, fetchPrice, getCustomerPortalUrl, getPriceId } from "@/lib/paddle";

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

  // ── Create checkout session ──────────────────────────
  const body = await request.json().catch(() => ({}));
  const { plan, period, email } = body as { plan?: string; period?: string; email?: string };

  if (!plan || !period || !email) {
    return NextResponse.json({ error: "Missing plan, period, or email" }, { status: 400 });
  }

  const priceId = getPriceId(plan as "pro" | "premium", period as "monthly" | "yearly");
  if (!priceId) {
    return NextResponse.json({ error: `No price ID configured for ${plan} ${period}` }, { status: 400 });
  }

  const successUrl = `${process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin}/app/subscription?checkout=success`;
  const result = await createCheckout({ priceId, customerEmail: email, successUrl });
  return NextResponse.json(result);
}

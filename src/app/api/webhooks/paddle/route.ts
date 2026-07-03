// ============================================================
// POST /api/webhooks/paddle
// Handles Paddle webhook events: subscription.* and transaction.*
// Verifies signature with PADDLE_WEBHOOK_SECRET then syncs to DB.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { syncSubscriptionToDB, type SubscriptionRecord } from "@/lib/paddle";

const WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET || "";

function verifySignature(body: string, signature: string): boolean {
  if (!WEBHOOK_SECRET || !signature) return false;
  try {
    const hmac = createHmac("sha256", WEBHOOK_SECRET);
    const digest = hmac.update(body).digest("hex");
    const parts = signature.split(";").map((p: string) => p.trim());
    for (const part of parts) {
      const [key, value] = part.split("=");
      if (key === "ts") continue; // timestamp
      if (key === "h1" && value === digest) return true;
    }
    // Also try raw compare
    return signature === digest;
  } catch { return false; }
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("paddle-signature") || "";

  // Verify webhook signature (skip in dev if secret not set)
  if (WEBHOOK_SECRET && WEBHOOK_SECRET.length > 10 && !verifySignature(body, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event_type: string; data: Record<string, unknown> };
  try { event = JSON.parse(body); } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const type = event.event_type || "";
  const data = event.data || {};

  console.log(`[Paddle Webhook] ${type}`, JSON.stringify(data).slice(0, 300));

  try {
    switch (type) {
      case "subscription.created":
      case "subscription.updated": {
        const sub = data as Record<string, unknown>;
        const items = (sub.items || []) as Array<Record<string, unknown>>;
        const firstItem = items[0] || {};
        const price = (firstItem.price || {}) as Record<string, unknown>;
        const unitPrice = (firstItem.unit_price || {}) as Record<string, unknown>;
        const billingPeriod = (sub.current_billing_period || {}) as Record<string, unknown>;
        const scheduledChange = (sub.scheduled_change || {}) as Record<string, unknown>;

        // Determine plan from price ID
        const priceId = String(price.id || "");
        const plan = priceId.includes("premium") ? "premium" : "pro";

        const record: SubscriptionRecord = {
          paddleSubId: String(sub.id || ""),
          paddleCustomerId: String(sub.customer_id || ""),
          plan,
          status: (sub.status || "active") as SubscriptionRecord["status"],
          priceId,
          currency: String(unitPrice.currency_code || "EUR"),
          unitPrice: String(unitPrice.amount || "0"),
          nextBilledAt: String(sub.next_billed_at || billingPeriod.ends_at || ""),
          createdAt: String(sub.created_at || new Date().toISOString()),
          updatedAt: String(sub.updated_at || new Date().toISOString()),
          cancelAt: String(scheduledChange.action) === "cancel" ? String(scheduledChange.effective_at || null) : null,
        };

        // Extract uid from custom_data or metadata
        const customData = (sub.custom_data || {}) as Record<string, unknown>;
        const metadata = (sub.metadata || {}) as Record<string, unknown>;
        const uid = String(customData.user_id || metadata.user_id || "");

        if (uid) await syncSubscriptionToDB(record, uid);

        // Also store in Firestore by customer_id for lookup
        console.log(`[Paddle] Synced ${plan} sub for uid=${uid}: ${sub.id}`);
        break;
      }

      case "subscription.canceled": {
        const sub = data as Record<string, unknown>;
        const customData = (sub.custom_data || {}) as Record<string, unknown>;
        const uid = String(customData.user_id || "");
        if (uid) {
          const record: SubscriptionRecord = {
            paddleSubId: String(sub.id || ""),
            paddleCustomerId: String(sub.customer_id || ""),
            plan: "pro",
            status: "canceled",
            priceId: "",
            currency: "EUR",
            unitPrice: "0",
            nextBilledAt: "",
            createdAt: String(sub.created_at || ""),
            updatedAt: new Date().toISOString(),
            cancelAt: new Date().toISOString(),
          };
          await syncSubscriptionToDB(record, uid);
        }
        console.log(`[Paddle] Canceled sub: ${sub.id}`);
        break;
      }

      case "transaction.completed": {
        const txn = data as Record<string, unknown>;
        const subId = String(txn.subscription_id || "");
        console.log(`[Paddle] Transaction completed for sub ${subId}: ${txn.id}`);
        break;
      }

      default:
        console.log(`[Paddle] Unhandled event: ${type}`);
    }
  } catch (e) {
    console.error(`[Paddle Webhook] Error processing ${type}:`, e);
    // Return 200 anyway — Paddle will retry on non-2xx
  }

  return NextResponse.json({ received: true });
}

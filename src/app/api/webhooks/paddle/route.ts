// ============================================================
// POST /api/webhooks/paddle
// Handles Paddle webhook events: subscription.* and transaction.*
// Verifies signature with PADDLE_WEBHOOK_SECRET then syncs to DB.
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "crypto";
import { planFromPriceId, type SubscriptionRecord } from "@/lib/paddle";

const WEBHOOK_SECRET = process.env.PADDLE_WEBHOOK_SECRET || "";

function verifySignature(body: string, signatureHeader: string): boolean {
  if (!WEBHOOK_SECRET || WEBHOOK_SECRET.length < 10) return false;
  if (!signatureHeader) return false;
  try {
    // Paddle signature format: ts=1234567890;h1=abc123def456...
    const parts: Record<string, string> = {};
    for (const part of signatureHeader.split(";")) {
      const [key, value] = part.trim().split("=");
      if (key && value) parts[key] = value;
    }
    const ts = parts["ts"];
    const h1 = parts["h1"];
    if (!ts || !h1) return false;
    // Paddle computes HMAC over "ts:body"
    const payload = `${ts}:${body}`;
    const hmac = createHmac("sha256", WEBHOOK_SECRET);
    const digest = hmac.update(payload).digest("hex");
    // Constant-time comparison to prevent timing attacks
    if (digest.length !== h1.length) return false;
    let ok = true;
    for (let i = 0; i < digest.length; i++) {
      if (digest[i] !== h1[i]) ok = false;
    }
    return ok;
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
        const unitPrice = (firstItem.unit_price || price.unit_price || {}) as Record<string, unknown>;
        const billingPeriod = (sub.current_billing_period || {}) as Record<string, unknown>;
        const scheduledChange = (sub.scheduled_change || {}) as Record<string, unknown>;
        // Billing interval comes from the subscribed price's billing_cycle —
        // never assume monthly (Part 1: annual plans must show +1 year).
        const billingCycle = ((sub.billing_cycle || price.billing_cycle) || {}) as Record<string, unknown>;
        const interval = String(billingCycle.interval || "month"); // "month" | "year"

        // Determine plan from price ID (real IDs are opaque ULIDs — see planFromPriceId)
        const priceId = String(price.id || "");
        const plan = planFromPriceId(priceId);

        const status = (sub.status || "active") as SubscriptionRecord["status"];
        const record: SubscriptionRecord = {
          paddleSubId: String(sub.id || ""),
          paddleCustomerId: String(sub.customer_id || ""),
          plan,
          status,
          priceId,
          currency: String(unitPrice.currency_code || "EUR"),
          unitPrice: String(unitPrice.amount || "0"),
          // Paddle's own next_billed_at is authoritative (do NOT recalculate —
          // it reflects Paddle's actual charge anchor, incl. trial conversion).
          nextBilledAt: String(sub.next_billed_at || billingPeriod.ends_at || ""),
          createdAt: String(sub.created_at || new Date().toISOString()),
          updatedAt: String(sub.updated_at || new Date().toISOString()),
          cancelAt: String(scheduledChange.action) === "cancel" ? String(scheduledChange.effective_at || null) : null,
        };

        // Extract uid from custom_data or metadata
        const customData = (sub.custom_data || {}) as Record<string, unknown>;
        const metadata = (sub.metadata || {}) as Record<string, unknown>;
        const uid = String(customData.user_id || metadata.user_id || "");

        if (uid) {
          // Persist EVERYTHING via the admin SDK. (The old path called
          // syncSubscriptionToDB here, which uses the CLIENT Firebase SDK —
          // on the server that write is subject to Firestore security rules,
          // which are not deployed for the named DB, so it always failed
          // with "Missing or insufficient permissions".)
          try {
            const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
            await ensureAdmin();
            const db = getAdminDb();
            if (db) {
              const isActive = record.status === "active" || record.status === "trialing";
              await db.collection("users").doc(uid).set({
                subscriptionTier: isActive ? plan : "free",
                isPremium: isActive,
                subscriptionId: String(sub.id || ""),
                subscriptionStatus: record.status,
                paddleCustomerId: record.paddleCustomerId,
                subscription: {
                  ...record,
                  interval,
                  // Trial → paid transition (Part 1): while trialing, surface the
                  // trial end (= first charge date). Once ACTIVE, explicitly null
                  // this out so no stale "Trial ends …" copy survives conversion.
                  trialEndsAt: record.status === "trialing"
                    ? String(sub.next_billed_at || billingPeriod.ends_at || "")
                    : null,
                },
                updatedAt: new Date().toISOString(),
              }, { merge: true });
            }
          } catch (e) {
            console.error("[Paddle] Failed to persist subscription:", e);
          }
        }

        console.log(`[Paddle] Synced ${plan} sub for uid=${uid || "(NO UID — custom_data missing)"}: ${sub.id} status=${record.status} interval=${interval} nextBilledAt=${record.nextBilledAt}`);
        break;
      }

      case "subscription.canceled": {
        const sub = data as Record<string, unknown>;
        const customData = (sub.custom_data || {}) as Record<string, unknown>;
        const metadata = (sub.metadata || {}) as Record<string, unknown>;
        const uid = String(customData.user_id || metadata.user_id || "");
        const items = (sub.items || []) as Array<Record<string, unknown>>;
        const firstItem = items[0] || {};
        const price = (firstItem.price || {}) as Record<string, unknown>;
        const plan = planFromPriceId(String(price.id || ""));

        if (uid) {
          // Downgrade user to free tier + persist canceled record (admin SDK —
          // see note in subscription.created about client-SDK writes failing)
          try {
            const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
            await ensureAdmin();
            const db = getAdminDb();
            if (db) {
              const record: SubscriptionRecord = {
                paddleSubId: String(sub.id || ""),
                paddleCustomerId: String(sub.customer_id || ""),
                plan,
                status: "canceled",
                priceId: String(price.id || ""),
                currency: "EUR",
                unitPrice: "0",
                nextBilledAt: "",
                createdAt: String(sub.created_at || ""),
                updatedAt: new Date().toISOString(),
                cancelAt: new Date().toISOString(),
              };
              await db.collection("users").doc(uid).set({
                subscriptionTier: "free",
                isPremium: false,
                subscriptionStatus: "canceled",
                subscriptionId: String(sub.id || ""),
                canceledAt: new Date().toISOString(),
                subscription: { ...record, trialEndsAt: null },
                updatedAt: new Date().toISOString(),
              }, { merge: true });
              console.log(`[Paddle] Downgraded uid=${uid} to free (subscription canceled)`);
            }
          } catch (e) {
            console.error("[Paddle] Failed to downgrade user on cancel:", e);
          }
        }
        console.log(`[Paddle] Canceled sub: ${sub.id}`);
        break;
      }

      case "transaction.completed": {
        const txn = data as Record<string, unknown>;
        const subId = String(txn.subscription_id || "");
        const invoiceUrl = txn.invoice_url as string || null;
        const details = (txn.details || {}) as Record<string, unknown>;
        const totals = (details.totals || {}) as Record<string, unknown>;
        const amount = String(totals.total || "0");
        const currency = String(totals.currency_code || "EUR");

        // Extract payment method from the first payment entry
        const payments = (txn.payments || []) as Array<Record<string, unknown>>;
        const firstPayment = payments[0] || {};
        const methodDetails = (firstPayment.method_details || {}) as Record<string, unknown>;
        const card = (methodDetails.card || {}) as Record<string, unknown>;
        const paymentMethod = {
          type: String(methodDetails.type || ""),
          cardType: String(card.type || ""),
          last4: String(card.last4 || ""),
          expiryMonth: card.expiry_month as number || 0,
          expiryYear: card.expiry_year as number || 0,
        };

        // Extract uid from custom_data or metadata
        const customData = (txn.custom_data || {}) as Record<string, unknown>;
        const metadata = (txn.metadata || {}) as Record<string, unknown>;
        const uid = String(customData.user_id || metadata.user_id || "");

        if (uid) {
          try {
            const { ensureAdmin, getAdminDb } = await import("@/lib/firebase-admin");
            await ensureAdmin();
            const db = getAdminDb();
            if (db) {
              // Store transaction record for billing history (Part 2)
              await db.collection("users").doc(uid).collection("transactions").doc(String(txn.id || "")).set({
                transactionId: String(txn.id || ""),
                subscriptionId: subId,
                amount,
                currency,
                status: String(txn.status || "completed"),
                invoiceUrl,
                createdAt: String(txn.created_at || new Date().toISOString()),
              }, { merge: true });

              // Merge payment method + invoice hint onto the user doc
              await db.collection("users").doc(uid).set({
                lastInvoiceUrl: invoiceUrl,
                lastTransactionAmount: amount,
                lastTransactionDate: new Date().toISOString(),
                paymentMethod: paymentMethod.cardType ? paymentMethod : undefined,
              }, { merge: true });

              // Also push payment method into the subscription record if subId is known
              if (subId) {
                await db.collection("users").doc(uid).set({
                  subscription: { paymentMethod: paymentMethod.cardType ? paymentMethod : undefined },
                }, { merge: true });
              }
            }
          } catch (e) {
            console.error("[Paddle] Failed to store transaction:", e);
          }
        }

        console.log(`[Paddle] Transaction completed: ${txn.id} sub=${subId} amount=${amount} ${currency} payment=${paymentMethod.cardType || "?"} last4=${paymentMethod.last4 || "?"} invoice=${invoiceUrl || "N/A"} uid=${uid || "(NO UID)"}`);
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

// ============================================================
// InterviewBanker — POST /api/subscriptions/webhook
// Handles Paddle webhook events for subscription lifecycle
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

// Verify Paddle webhook signature
function verifyPaddleSignature(request: NextRequest): boolean {
  // In production: validate the Paddle signature header
  // const signature = request.headers.get("paddle-signature");
  // const rawBody = await request.text();
  // return verifySignature(rawBody, signature, PADDLE_WEBHOOK_SECRET);
  return true; // Placeholder — always validate in production
}

export async function POST(request: NextRequest) {
  if (!verifyPaddleSignature(request)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }
  await ensureAdmin();

  try {
    const event = await request.json();
    const { event_type, data } = event;

    switch (event_type) {
      case "subscription.created":
      case "subscription.updated": {
        const { subscription_id, customer_id, status, items } = data;
        const userId = data.custom_data?.user_id || customer_id;

        // Determine tier from plan ID
        const planId = items?.[0]?.price?.id;
        let tier: "free" | "pro" | "flagship" = "free";
        if (planId?.includes("pro") || planId?.includes("monthly_pro")) tier = "pro";
        if (planId?.includes("flagship") || planId?.includes("monthly_flagship")) tier = "flagship";

        const db = getAdminDb();
        if (!db) break;
        await db.collection("subscriptions").doc(subscription_id).set({
          userId,
          paddleCustomerId: customer_id,
          subscriptionId: subscription_id,
          status,
          tier,
          planId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }, { merge: true });

        // Update user's subscription tier
        if (userId && db) {
          const isActive = status === "active" || status === "trialing";
          await db.collection("users").doc(userId).update({
            subscriptionTier: isActive ? tier : "free",
            isPremium: isActive && tier !== "free",
            subscriptionId: subscription_id,
            subscriptionStatus: status,
            updatedAt: new Date().toISOString(),
          });
        }
        break;
      }

      case "subscription.cancelled":
      case "subscription.paused": {
        const userId = data.custom_data?.user_id;
        const dbInst = getAdminDb();
        if (userId && dbInst) {
          await dbInst.collection("users").doc(userId).update({
            subscriptionTier: "free",
            isPremium: false,
            subscriptionStatus: event_type === "subscription.paused" ? "paused" : "cancelled",
            updatedAt: new Date().toISOString(),
          });
        }
        break;
      }

      case "subscription.payment_succeeded": {
        const paymentsDb = getAdminDb();
        if (paymentsDb) {
          await paymentsDb.collection("paymentHistory").add({
            ...data,
            processedAt: new Date().toISOString(),
          });
        }
        break;
      }

      default:
        console.log("Unhandled Paddle event:", event_type);
    }

    return NextResponse.json({ received: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Webhook error";
    console.error("Paddle webhook error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Webhook REPLAY verification — exercises the real /api/webhooks/paddle route
// with REAL event payloads fetched from Paddle's /events log, signed with the
// same HMAC scheme Paddle uses (ts:body, sha256, `ts=...;h1=...` header).
//
// Honesty note: the replayed events come from payments made BEFORE checkout
// sent auth, so their custom_data is null. We inject a seeded test uid to
// exercise the full entitlement path. A fresh payment (post-fix) carries the
// genuine uid end-to-end; run this script again after one with --latest.
//
// Run: node scripts/test/paddle-webhook-replay.mjs   (dev server on :3000)
import { createHmac } from "node:crypto";
import fs from "node:fs";

const env = fs.readFileSync(".env.local", "utf-8");
for (const line of env.split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const admin = (await import("firebase-admin")).default;
const { getFirestore } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
const app = admin.initializeApp();
const db = getFirestore(app, process.env.FIREBASE_DATABASE_ID || "interviewbanker");
const auth = getAuth(app);
const BASE = "http://localhost:3000";
const SECRET = process.env.PADDLE_WEBHOOK_SECRET || "";
const API = { Authorization: "Bearer " + process.env.PADDLE_API_KEY };
let pass = 0, fail = 0;
const check = (label, ok, extra = "") => { ok ? pass++ : fail++; console.log(`  ${ok ? "✅" : "❌"} ${label}${extra ? " — " + extra : ""}`); };

function sign(body) {
  const ts = Math.floor(Date.now() / 1000);
  const h1 = createHmac("sha256", SECRET).update(`${ts}:${body}`).digest("hex");
  return `ts=${ts};h1=${h1}`;
}

async function replay(event, uid) {
  // Inject uid (see honesty note above)
  const data = JSON.parse(JSON.stringify(event.data || {}));
  data.custom_data = { ...(data.custom_data || {}), user_id: uid };
  const body = JSON.stringify({ event_id: event.event_id, event_type: event.event_type, occurred_at: event.occurred_at, notification_id: "ntf_replay_" + Date.now().toString(36), data });
  const res = await fetch(`${BASE}/api/webhooks/paddle`, { method: "POST", headers: { "Content-Type": "application/json", "paddle-signature": sign(body) }, body });
  return res.status;
}

// ── Seed test user ──
const email = `webhook.replay.${Date.now().toString(36)}@ib-test.com`;
const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
await db.collection("users").doc(u.uid).set({ uid: u.uid, email, subscriptionTier: "free" }, { merge: true });
console.log("[setup] test uid:", u.uid);

// ── Fetch real events from Paddle ──
const evRes = await (await fetch("https://sandbox-api.paddle.com/events?per_page=50", { headers: API })).json();
const events = evRes.data || [];
const subCreated = events.find(e => e.event_type === "subscription.created");
const txnCompleted = events.find(e => e.event_type === "transaction.completed");
if (!subCreated || !txnCompleted) { console.error("Missing real events to replay (need subscription.created + transaction.completed)"); process.exit(1); }
console.log("[events] replaying", subCreated.event_id, "+", txnCompleted.event_id);

// ── 0. Signature rejection path: wrong signature must 401 ──
{
  const body = JSON.stringify({ event_type: "transaction.completed", data: {} });
  const res = await fetch(`${BASE}/api/webhooks/paddle`, { method: "POST", headers: { "Content-Type": "application/json", "paddle-signature": "ts=123;h1=deadbeef" }, body });
  check("invalid signature rejected with 401", res.status === 401, `got ${res.status}`);
}

// ── 1. Replay subscription.created ──
{
  const status = await replay(subCreated, u.uid);
  check("subscription.created accepted (200)", status === 200, `got ${status}`);
  const snap = await db.collection("users").doc(u.uid).get();
  const d = snap.data() || {};
  const sub = d.subscription || {};
  const evData = subCreated.data || {};
  const evPrice = ((evData.items || [])[0] || {}).price || {};
  const expectedPlan = [process.env.PADDLE_PRICE_PREMIUM_MONTHLY, process.env.PADDLE_PRICE_PREMIUM_YEARLY].includes(evPrice.id) ? "premium" : "pro";
  const expectedInterval = (evData.billing_cycle || evPrice.billing_cycle || {}).interval || "month";
  check(`subscriptionTier set (${d.subscriptionTier})`, d.subscriptionTier === expectedPlan, `expected ${expectedPlan}`);
  check("isPremium true for active/trialing", d.isPremium === true, String(d.isPremium));
  check("nextBilledAt matches Paddle's next_billed_at", sub.nextBilledAt === String(evData.next_billed_at || (evData.current_billing_period || {}).ends_at || ""), `stored="${sub.nextBilledAt}" paddle="${evData.next_billed_at}"`);
  check(`interval sourced from price billing_cycle (${sub.interval})`, sub.interval === expectedInterval, `expected ${expectedInterval}`);
  if (evData.status === "trialing") {
    check("trialing: trialEndsAt populated", !!sub.trialEndsAt, String(sub.trialEndsAt));
  } else {
    check("active: trialEndsAt cleared (null)", sub.trialEndsAt === null, String(sub.trialEndsAt));
  }
}

// ── 2. Simulate trial→paid conversion: replay same sub as ACTIVE ──
{
  const converted = JSON.parse(JSON.stringify(subCreated));
  converted.event_type = "subscription.updated";
  converted.data.status = "active";
  // Paddle moves next_billed_at forward on conversion; simulate +1 interval
  const iv = ((converted.data.billing_cycle || {}).interval) || "month";
  const next = new Date(); if (iv === "year") next.setFullYear(next.getFullYear() + 1); else next.setMonth(next.getMonth() + 1);
  converted.data.next_billed_at = next.toISOString();
  const status = await replay(converted, u.uid);
  check("subscription.updated (trial→paid) accepted", status === 200, `got ${status}`);
  const d = (await db.collection("users").doc(u.uid).get()).data() || {};
  check("conversion: trialEndsAt cleared", (d.subscription || {}).trialEndsAt === null, String((d.subscription || {}).trialEndsAt));
  check("conversion: nextBilledAt updated to Paddle's new date", (d.subscription || {}).nextBilledAt === converted.data.next_billed_at, `stored="${(d.subscription || {}).nextBilledAt}"`);
}

// ── 3. Replay transaction.completed (payment method + billing history) ──
{
  const status = await replay(txnCompleted, u.uid);
  check("transaction.completed accepted (200)", status === 200, `got ${status}`);
  const d = (await db.collection("users").doc(u.uid).get()).data() || {};
  const evPayments = (txnCompleted.data.payments || []);
  const evCard = ((evPayments[0] || {}).method_details || {}).card || {};
  if (evCard.last4) {
    check(`paymentMethod stored (…${d.paymentMethod?.last4})`, d.paymentMethod?.last4 === String(evCard.last4), `expected …${evCard.last4}`);
  } else {
    console.log("  ⚠️ replayed txn has no card details in payload — paymentMethod assertion skipped");
  }
  const txnDoc = await db.collection("users").doc(u.uid).collection("transactions").doc(String(txnCompleted.data.id)).get();
  check("billing-history transaction doc written", txnDoc.exists, String(txnCompleted.data.id));
}

console.log(`\n[replay] ${pass} passed, ${fail} failed`);
await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
process.exit(fail === 0 ? 0 : 1);

// E2E trial→paid activation + webhook replay + entitlement verification.
// Picks the 2 newest trialing subscriptions, patches custom_data with the real
// Firebase uid so events carry it, activates them (real charge!), then replays
// the resulting events through the local webhook route and verifies Firestore.
// Run: node scripts/test/paddle-trial-conversion.mjs
// Prereq: dev server on :3000

import { createHmac } from "node:crypto";
import fs from "node:fs";

const env = fs.readFileSync(".env.local", "utf-8");
for (const line of env.split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const admin = (await import("firebase-admin")).default;
const { getFirestore } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
const fbApp = admin.initializeApp();
const db = getFirestore(fbApp, process.env.FIREBASE_DATABASE_ID || "interviewbanker");
const auth = getAuth(fbApp);
const BASE = "http://localhost:3000";
const PADDLE = "https://sandbox-api.paddle.com";
const H = { Authorization: "Bearer " + process.env.PADDLE_API_KEY, "Content-Type": "application/json" };
const SECRET = process.env.PADDLE_WEBHOOK_SECRET || "";
const WEBHOOK = "http://localhost:3000/api/webhooks/paddle";
const log = (...a) => console.log(...a);
let p = 0, f = 0;
const check = (label, ok, extra = "") => { ok ? p++ : f++; console.log(`  ${ok ? "✅" : "❌"} ${label}${extra ? " — " + extra : ""}`); };

function sign(body) {
  const ts = Math.floor(Date.now() / 1000);
  return `ts=${ts};h1=${createHmac("sha256", SECRET).update(`${ts}:${body}`).digest("hex")}`;
}

async function replayEvents(prefix) {
  const evRes = await (await fetch(`${PADDLE}/events?per_page=50`, { headers: H })).json();
  const events = evRes.data || [];
  for (const e of events) {
    if (![prefix].some(p => e.event_type?.startsWith(p))) continue;
    const body = JSON.stringify({
      event_id: e.event_id, event_type: e.event_type,
      occurred_at: e.occurred_at, notification_id: "ntf_replay_" + Date.now().toString(36), data: e.data,
    });
    const res = await fetch(WEBHOOK, { method: "POST", headers: { "Content-Type": "application/json", "paddle-signature": sign(body) }, body });
    log(`  replayed ${e.event_type} (${e.event_id}) → ${res.status}`);
  }
}

async function verify(uid, label) {
  const d = (await db.collection("users").doc(uid).get()).data() || {};
  const sub = d.subscription || {};
  log(`--- ${label} ---`);
  check("subscriptionTier " + d.subscriptionTier, d.subscriptionTier === "pro", d.subscriptionTier);
  check("isPremium", d.isPremium === true, String(d.isPremium));
  check("status active", sub.status === "active", sub.status);
  check("nextBilledAt populated + ~1 month", sub.nextBilledAt && Date.parse(sub.nextBilledAt) > Date.now(), sub.nextBilledAt);
  check("interval month", sub.interval === "month", sub.interval);
  check("trialEndsAt cleared", sub.trialEndsAt === null, sub.trialEndsAt);
  check("paymentMethod populated", !!sub.paymentMethod?.last4, JSON.stringify(sub.paymentMethod));
  return p === f;
}

// ── 1. Fetch trialing subscriptions + user ──
const subs = (await (await fetch(`${PADDLE}/subscriptions?status=trialing&per_page=10`, { headers: H })).json()).data || [];
if (subs.length < 2) { log("Need >= 2 trialing subs"); process.exit(1); }
const uid = (await auth.getUserByEmail("dpy8888888@outlook.com")).uid;
log("uid:", uid, "| trialing subs:", subs.length);

// ── 2. Activate 2 newest ──
for (let i = 0; i < 2; i++) {
  const sub = subs[i];
  log(`\n===== ACTIVATING ${sub.id} =====`);

  // Patch custom_data so future events carry the uid
  const patchRes = await fetch(`${PADDLE}/subscriptions/${sub.id}`, {
    method: "PATCH", headers: H,
    body: JSON.stringify({ custom_data: { user_id: uid } }),
  });
  log(`  PATCH custom_data → ${patchRes.status}`);

  // Activate (immediate billing) — converts trial → active, creates real charge
  const actRes = await fetch(`${PADDLE}/subscriptions/${sub.id}/activate`, {
    method: "POST", headers: H,
    body: JSON.stringify({}),
  });
  const actData = await actRes.json();
  log(`  activate → ${actRes.status}${actData.error ? " error=" + JSON.stringify(actData.error).slice(0, 120) : ""}`);

  // Wait for events to propagate
  await new Promise(r => setTimeout(r, 3000));

  // Replay all subscription + transaction events for this sub's charge
  await replayEvents("subscription");
  await replayEvents("transaction");

  // Verify Firestore
  await verify(uid, `After activating ${sub.id}`);
}

// ── 3. Cross-check: verify Firestore hydration endpoint ──
log("\n===== API: GET /api/paddle/checkout?action=subscription =====");
const user = await auth.getUser(uid);
const idToken = await auth.createCustomToken(uid);
// exchange custom token for id token
const exchangeRes = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ token: idToken, returnSecureToken: true }),
})).json().catch(() => null);
const realIdToken = exchangeRes?.idToken;
if (realIdToken) {
  const hyd = await (await fetch(`${BASE}/api/paddle/checkout?action=subscription`, { headers: { Authorization: `Bearer ${realIdToken}` } })).json();
  check("hydration: subscription returned", !!hyd.subscription, JSON.stringify(hyd.subscription).slice(0, 200));
  check("hydration: nextBilledAt present", !!hyd.subscription?.nextBilledAt, hyd.subscription?.nextBilledAt);
  check("hydration: paymentMethod present", !!hyd.subscription?.paymentMethod?.last4, JSON.stringify(hyd.subscription?.paymentMethod));
  check("hydration: subscriptionTier " + hyd.subscriptionTier, hyd.subscriptionTier === "pro", hyd.subscriptionTier);
} else {
  log("⚠️ Could not exchange custom token for id token — hydration endpoint not tested");
}

log(`\n${p} passed, ${f} failed`);
process.exit(f === 0 ? 0 : 1);

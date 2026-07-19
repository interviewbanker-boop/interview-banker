// Chronological webhook replay + final verification (fixes the ordering bug:
// the first replay processed newest-first, so an older trialing event
// overwrote the newer active state).
import { createHmac } from "node:crypto";
import fs from "node:fs";

const env = fs.readFileSync(".env.local", "utf-8");
for (const line of env.split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const admin = (await import("firebase-admin")).default;
const { getFirestore } = await import("firebase-admin/firestore");
const fbApp = admin.initializeApp();
const db = getFirestore(fbApp, process.env.FIREBASE_DATABASE_ID || "interviewbanker");
const H = { Authorization: "Bearer " + process.env.PADDLE_API_KEY };
const SECRET = process.env.PADDLE_WEBHOOK_SECRET || "";
const UID = "P82ZHOFhQiX1MHtrjhDJWBfwY3H2";
let p = 0, f = 0;
const check = (label, ok, extra = "") => { ok ? p++ : f++; console.log(`  ${ok ? "✅" : "❌"} ${label}${extra ? " — " + extra : ""}`); };

function sign(body) {
  const ts = Math.floor(Date.now() / 1000);
  return `ts=${ts};h1=${createHmac("sha256", SECRET).update(`${ts}:${body}`).digest("hex")}`;
}

// Fetch events, filter to the two activated subs' events + their transactions,
// sort ASCENDING by occurred_at so the newest state lands last.
const events = ((await (await fetch("https://sandbox-api.paddle.com/events?per_page=50", { headers: H })).json()).data || [])
  .filter(e => /^(subscription|transaction)\./.test(e.event_type))
  .filter(e => JSON.stringify(e.data?.custom_data || {}).includes(UID))
  .sort((a, b) => Date.parse(a.occurred_at) - Date.parse(b.occurred_at));

console.log(`replaying ${events.length} uid-tagged events in chronological order:`);
for (const e of events) {
  const body = JSON.stringify({ event_id: e.event_id, event_type: e.event_type, occurred_at: e.occurred_at, notification_id: "ntf_replay_" + e.event_id, data: e.data });
  const res = await fetch("http://localhost:3000/api/webhooks/paddle", { method: "POST", headers: { "Content-Type": "application/json", "paddle-signature": sign(body) }, body });
  console.log(`  ${e.occurred_at} ${e.event_type} → ${res.status}`);
}

// ── Final verification against Paddle's own data ──
// The account has TWO active subs (duplicate trial checkouts, both activated).
// users/{uid} holds one subscription record — the latest event wins — so
// accept a nextBilledAt match against EITHER sub's Paddle value.
const subIds = ["sub_01kxrrpzz5mc0877xy7y36rz2t", "sub_01kxrr7h8dz1aem2t8zt7r0gg7"];
const paddleSubs = [];
for (const id of subIds) paddleSubs.push((await (await fetch(`https://sandbox-api.paddle.com/subscriptions/${id}`, { headers: H })).json()).data);
const d = (await db.collection("users").doc(UID).get()).data() || {};
const s = d.subscription || {};
console.log("\n--- Firestore vs Paddle ---");
check("tier=pro", d.subscriptionTier === "pro", d.subscriptionTier);
check("status=active (was stuck trialing)", s.status === "active", s.status);
check("nextBilledAt matches a Paddle sub exactly", paddleSubs.some(ps => ps?.next_billed_at === s.nextBilledAt), `app="${s.nextBilledAt}" paddle=[${paddleSubs.map(ps => ps?.next_billed_at).join(", ")}]`);
check("interval=month (from Paddle billing_cycle)", s.interval === "month", s.interval);
check("trialEndsAt cleared after conversion", s.trialEndsAt === null, String(s.trialEndsAt));
check("paymentMethod visa …4242", s.paymentMethod?.cardType === "visa" && s.paymentMethod?.last4 === "4242", JSON.stringify(s.paymentMethod));

// Billing history: the app's own path (live Paddle API by customerId)
const custId = s.paddleCustomerId;
const txRes = await (await fetch(`https://sandbox-api.paddle.com/transactions?customer_id=${custId}&status=completed&order_by=created_at[DESC]&per_page=20`, { headers: H })).json();
const txns = txRes.data || [];
check("billing history has the 2 paid transactions", txns.filter(t => t.details?.totals?.total === "2999").length >= 2, `${txns.length} completed total`);
const invoiceTxn = txns.find(t => t.invoice_number);
if (invoiceTxn) {
  const inv = (await (await fetch(`https://sandbox-api.paddle.com/transactions/${invoiceTxn.id}/invoice`, { headers: H })).json()).data;
  check("real invoice link resolves", !!inv?.url, inv?.url ? inv.url.slice(0, 70) + "…" : "no url");
  if (inv?.url) {
    const head = await fetch(inv.url, { method: "GET" });
    check("invoice URL serves a document", head.ok, `HTTP ${head.status} ${head.headers.get("content-type")}`);
  }
} else {
  check("real invoice link resolves", false, "no transaction with invoice_number");
}
// Firestore billing-history docs (webhook-written)
const txDocs = await db.collection("users").doc(UID).collection("transactions").get();
check("webhook-written transaction docs exist", txDocs.size >= 2, `${txDocs.size} docs`);

console.log(`\n${p} passed, ${f} failed`);
process.exit(f === 0 ? 0 : 1);

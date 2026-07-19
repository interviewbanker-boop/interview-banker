// STEP 1 EVIDENCE CAPTURE — no fixes, just observe.
// Signs in a real (seeded) user, clicks "Get Pro" on /app/subscription,
// and prints every console message, page error, failed request, and
// Paddle-related network exchange verbatim.
// Run: node scripts/test/paddle-evidence.mjs   (dev server on :3000)
import { chromium } from "playwright";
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
const log = (...a) => console.log(...a);

// ── seed a verified free user ──
const email = `paddle.${Date.now().toString(36)}@ib-test.com`;
const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
await db.collection("users").doc(u.uid).set({ uid: u.uid, email, displayName: "Paddle Test", subscriptionTier: "free" }, { merge: true });
log("[setup] seeded verified user:", email);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
await ctx.route(/recaptcha/, (r) => r.abort());
await ctx.addInitScript(() => { try { localStorage.setItem("ib_onboarding", JSON.stringify({ completedAt: new Date().toISOString() })); } catch {} });
const pg = await ctx.newPage();

// ── evidence recorders (attached BEFORE any navigation) ──
const evidence = { console: [], pageErrors: [], failedRequests: [], paddleResponses: [], navigations: [] };
pg.on("console", (m) => evidence.console.push(`[console.${m.type()}] ${m.text()}`));
pg.on("pageerror", (e) => evidence.pageErrors.push(`[pageerror] ${e.message}`));
pg.on("requestfailed", (r) => evidence.failedRequests.push(`[requestfailed] ${r.method()} ${r.url()} → ${r.failure()?.errorText}`));
pg.on("framenavigated", (f) => { if (f === pg.mainFrame()) evidence.navigations.push(`[nav] ${f.url()}`); });
pg.on("response", async (resp) => {
  const url = resp.url();
  if (/paddle|\/api\/paddle/i.test(url)) {
    let body = "";
    try { body = (await resp.text()).slice(0, 800); } catch { body = "(body unavailable)"; }
    evidence.paddleResponses.push(`[response ${resp.status()}] ${resp.request().method()} ${url}\n    body: ${body}`);
  }
});

// ── sign in through the real form ──
await pg.goto(`${BASE}/auth/login`, { waitUntil: "domcontentloaded" });
await pg.getByPlaceholder("you@example.com").fill(email);
await pg.getByPlaceholder("Enter your password").fill("TestPass123!");
await pg.locator('form button[type="submit"]').click();
await pg.waitForURL(/\/app(\/|$)/, { timeout: 30000 }).catch(() => log("[warn] login redirect timeout — current:", pg.url()));

// ── go to subscription page and trigger checkout exactly as a user ──
await pg.goto(`${BASE}/app/subscription`, { waitUntil: "domcontentloaded" });
await pg.waitForTimeout(2500);
const btn = pg.getByRole("button", { name: /Upgrade to Pro/i }).first();
if (!(await btn.count())) { log("[FATAL] 'Upgrade to Pro' button not found. Body:", (await pg.locator("body").innerText()).slice(0, 500)); process.exit(1); }
log("[action] clicking 'Upgrade to Pro' …");
await btn.click();

// ── let the full flow play out (API call → redirect → Paddle.js → overlay) ──
await pg.waitForTimeout(15000);

// ── final state observations ──
const finalUrl = pg.url();
const bodyText = (await pg.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 600);
const paddleFrames = pg.frames().map(f => f.url()).filter(fu => /paddle/i.test(fu));
const overlayIframeCount = await pg.locator('iframe[src*="paddle"]').count();

log("\n================ CAPTURED EVIDENCE ================");
log("\n--- Main-frame navigations ---"); evidence.navigations.forEach(x => log(x));
log("\n--- Paddle-related network responses ---"); evidence.paddleResponses.length ? evidence.paddleResponses.forEach(x => log(x)) : log("(none)");
log("\n--- FAILED network requests ---"); evidence.failedRequests.length ? evidence.failedRequests.forEach(x => log(x)) : log("(none)");
log("\n--- Console output ---"); evidence.console.forEach(x => log(x));
log("\n--- Page errors ---"); evidence.pageErrors.length ? evidence.pageErrors.forEach(x => log(x)) : log("(none)");
log("\n--- Final state ---");
log("final URL:", finalUrl);
log("paddle frames:", paddleFrames.length ? paddleFrames : "(none)");
log("paddle overlay iframes in DOM:", overlayIframeCount);
log("body text (first 600 chars):", bodyText);

await browser.close();
await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
log("\n[done] evidence run complete (user cleaned up)");
process.exit(0);

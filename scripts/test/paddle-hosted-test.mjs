// Quick test: does "Upgrade to Pro" now redirect to Paddle's hosted checkout
// page (not the broken _ptxn overlay)? Verifies the proxy-workaround flow.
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

const email = `paddle.hosted.${Date.now().toString(36)}@ib-test.com`;
const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
await db.collection("users").doc(u.uid).set({ uid: u.uid, email, displayName: "Paddle Hosted Test", subscriptionTier: "free" }, { merge: true });
console.log("[setup] user:", email);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
await ctx.route(/recaptcha/, (r) => r.abort());
await ctx.addInitScript(() => { try { localStorage.setItem("ib_onboarding", JSON.stringify({ completedAt: new Date().toISOString() })); } catch {} });
const pg = await ctx.newPage();
const events = [];
pg.on("console", (m) => { const t = m.text(); if (/\[Paddle\]/i.test(t)) events.push(t); });

// login
await pg.goto(`${BASE}/auth/login`, { waitUntil: "domcontentloaded" });
await pg.getByPlaceholder("you@example.com").fill(email);
await pg.getByPlaceholder("Enter your password").fill("TestPass123!");
await pg.locator('form button[type="submit"]').click();
await pg.waitForURL(/\/app(\/|$)/, { timeout: 30000 });

// go to subscription + click Upgrade
await pg.goto(`${BASE}/app/subscription`, { waitUntil: "domcontentloaded" });
await pg.waitForTimeout(2000);
await pg.getByRole("button", { name: /Upgrade to Pro/i }).first().click();

// wait for redirect
await pg.waitForTimeout(8000);
const finalUrl = pg.url();
console.log("\n--- RESULTS ---");
console.log("final URL:", finalUrl);
console.log("Paddle console events:");
for (const e of events) console.log("  ", e);
console.log("redirects to paddle.com?", /paddle\.com/.test(finalUrl) ? "YES (hosted checkout page!)" : "NO");
console.log("stuck on _ptxn overlay?", /_ptxn/.test(finalUrl) ? "YES" : "NO");

// If we did reach Paddle, check if the page shows a payment form
if (/paddle\.com/.test(finalUrl)) {
  const bodyText = (await pg.locator("body").innerText().catch(() => "")).slice(0, 300);
  console.log("Paddle page body (first 300 chars):", bodyText);
  await pg.screenshot({ path: "scripts/test/artifacts/paddle-hosted-page.png" });
  console.log("screenshot saved to scripts/test/artifacts/paddle-hosted-page.png");
}

await browser.close();
await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
console.log("\n[done]");
process.exit(0);

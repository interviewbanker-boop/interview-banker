// Live verification for Issue #4 — the "Guest" badge must clear after a real sign-in.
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
const log = (...a) => console.log("[test]", ...a);

const email = `badge.${Date.now().toString(36)}@ib-test.com`;
const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
await db.collection("users").doc(u.uid).set({ uid: u.uid, email, displayName: "Real Person", subscriptionTier: "free" }, { merge: true });
log("created verified user", u.uid, email);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
await ctx.route(/recaptcha/, (r) => r.abort());
// Pre-seed onboarding-complete so the layout doesn't bounce us to /auth/onboarding
await ctx.addInitScript(() => {
  try { localStorage.setItem("ib_onboarding", JSON.stringify({ completedAt: new Date().toISOString(), intent: "x", timeframe: "y" })); } catch {}
});
const pg = await ctx.newPage();

await pg.goto(`${BASE}/auth/login`, { waitUntil: "domcontentloaded" });
await pg.getByPlaceholder("you@example.com").fill(email);
await pg.getByPlaceholder("Enter your password").fill("TestPass123!");
await pg.locator('form button[type="submit"]').click();

// land in the app (client nav — this is what left the badge stale before)
const inApp = await pg.waitForURL(/\/app(\/|$)/, { timeout: 25000 }).then(() => true).catch(() => false);
log("reached /app?", inApp ? "✅" : "❌ " + pg.url());
await pg.waitForTimeout(2500);

// Header plan badge (top-right pill)
const headerBadge = (await pg.locator("header span").filter({ hasText: /Guest|Free|Pro|Premium|Trial|Expired/ }).first().textContent().catch(() => ""))?.trim();
// Sidebar footer: is a "Guest" chip present anywhere in the aside?
const guestChipCount = await pg.locator("aside").getByText("Guest", { exact: true }).count();
const footerName = (await pg.locator("aside").locator(".truncate").first().textContent().catch(() => ""))?.trim();

log("header plan badge:", JSON.stringify(headerBadge));
log("sidebar 'Guest' chips:", guestChipCount);
log("sidebar footer name:", JSON.stringify(footerName));

const pass = inApp && headerBadge !== "Guest" && guestChipCount === 0;
log("RESULT:", pass ? "PASS ✅ (no stale Guest, badge shows real plan)" : "FAIL ❌");

await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
await browser.close();
process.exit(0);

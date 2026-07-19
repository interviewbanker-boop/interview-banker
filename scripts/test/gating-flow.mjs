// Live verification for Issue #5 — gated features must distinguish 3 states:
//   guest -> Sign In ; signed-in free -> Upgrade ; signed-in with plan -> feature.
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
const bodyText = async (pg) => (await pg.locator("body").innerText()).replace(/\s+/g, " ");

const browser = await chromium.launch({ headless: true });

// ---- STATE 1: GUEST visiting a gated page ----
{
  const ctx = await browser.newContext();
  await ctx.route(/recaptcha/, (r) => r.abort());
  const pg = await ctx.newPage();
  await pg.goto(`${BASE}/app/ai-assistant`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(3000);
  const t = await bodyText(pg);
  const hasSignIn = /Sign in to access|Sign In/i.test(t);
  log("GUEST /app/ai-assistant shows Sign In?", hasSignIn ? "✅ yes" : "❌ no");
  await ctx.close();
}

// ---- STATE 2 & 3: signed-in FREE, then signed-in PRO ----
const email = `gate.${Date.now().toString(36)}@ib-test.com`;
const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
await db.collection("users").doc(u.uid).set({ uid: u.uid, email, displayName: "Gate Test", subscriptionTier: "free" }, { merge: true });
log("created verified FREE user", email);

async function signedInContext(seedSubscription) {
  const ctx = await browser.newContext();
  await ctx.route(/recaptcha/, (r) => r.abort());
  await ctx.addInitScript((sub) => {
    try {
      localStorage.setItem("ib_onboarding", JSON.stringify({ completedAt: new Date().toISOString() }));
      if (sub) localStorage.setItem("ib_subscription", sub);
    } catch {}
  }, seedSubscription);
  const pg = await ctx.newPage();
  await pg.goto(`${BASE}/auth/login`, { waitUntil: "domcontentloaded" });
  await pg.getByPlaceholder("you@example.com").fill(email);
  await pg.getByPlaceholder("Enter your password").fill("TestPass123!");
  await pg.locator('form button[type="submit"]').click();
  await pg.waitForURL(/\/app(\/|$)/, { timeout: 25000 }).catch(() => {});
  return { ctx, pg };
}

// STATE 2 — FREE
{
  const { ctx, pg } = await signedInContext(null);
  // ?company= prefill drops straight into live-coach mode, where the free-plan gate renders
  await pg.goto(`${BASE}/app/ai-assistant?company=Goldman%20Sachs`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(3000);
  const t = await bodyText(pg);
  const upgrade = /Upgrade to Pro|Pro Feature/i.test(t);
  const wrongSignIn = /Sign in to access AI-powered/i.test(t);
  log("FREE /app/ai-assistant (live-coach) shows UPGRADE (not Sign In)?", (upgrade && !wrongSignIn) ? "✅ yes" : `❌ (upgrade=${upgrade}, signIn=${wrongSignIn})`);

  await pg.goto(`${BASE}/app/interviews`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(2500);
  const t2 = await bodyText(pg);
  const hubShown = /Interview Practice Hub/i.test(t2) && !/Sign In to Start Practicing/i.test(t2);
  log("FREE /interviews shows the Hub (not Sign In)?", hubShown ? "✅ yes" : "❌ no");
  await ctx.close();
}

// STATE 3 — PRO (seed an active pro subscription)
{
  const { ctx, pg } = await signedInContext(JSON.stringify({ status: "active", plan: "pro" }));
  await pg.goto(`${BASE}/app/ai-assistant?company=Goldman%20Sachs`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(3000);
  const t = await bodyText(pg);
  const feature = !/Upgrade to Pro|Sign in to access/i.test(t); // no gate = feature shown
  log("PRO /app/ai-assistant (live-coach) shows the FEATURE (no gate)?", feature ? "✅ yes" : "❌ still gated");
  await ctx.close();
}

await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
await browser.close();
log("done.");
process.exit(0);

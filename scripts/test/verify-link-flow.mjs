// Live verification for the link-only flow (#2 new direction):
//  - signup sends a verification LINK (no 6-digit code), verify-code page shows NO code input
//  - unverified users are gated out of /app/*
//  - "clicking the link" (simulated via Admin setting emailVerified) lands the user in the app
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
const stamp = Date.now().toString(36);
const EMAIL = `link.${stamp}@ib-test.com`;
const log = (...a) => console.log("[test]", ...a);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
await ctx.route(/recaptcha/, (r) => r.abort());
const apiCalls = [];
const pg = await ctx.newPage();
pg.on("request", (r) => { if (/\/api\/auth\//.test(r.url())) apiCalls.push(r.url().replace(BASE, "")); });
pg.on("console", (m) => { if (/\[Verify\]|verification link/i.test(m.text())) log("BROWSER>", m.text()); });

log("signup", EMAIL);
await pg.goto(`${BASE}/auth/login?mode=signup`, { waitUntil: "domcontentloaded" });
await pg.getByPlaceholder("you@example.com").fill(EMAIL);
await pg.getByPlaceholder("First").fill("Link");
await pg.getByPlaceholder("Surname").fill("Test");
await pg.getByPlaceholder("your_username").fill("lnk_" + stamp.slice(-6));
await pg.getByPlaceholder("Min. 8 characters with letters & numbers").fill("TestPass123!");
await pg.getByPlaceholder("Re-enter your password").fill("TestPass123!");
await pg.selectOption("select", { index: 1 });
await pg.check('input[type="checkbox"]');
await pg.waitForTimeout(1200);
await pg.locator('form button[type="submit"]').click();
await pg.waitForURL(/\/auth\/verify-code/, { timeout: 25000 }).catch(() => {});
await pg.waitForTimeout(2000);
log("after signup URL:", pg.url());

// 1. verify-code page shows LINK flow, NO 6-digit code input
const bodyText = (await pg.locator("body").innerText()).replace(/\s+/g, " ");
const codeInputs = await pg.locator('input[inputmode="numeric"], input[maxlength="6"]').count();
const showsLink = /verification link/i.test(bodyText);
const hasResend = /resend verification email/i.test(bodyText);
log("code input present?", codeInputs === 0 ? "✅ none (good)" : `❌ ${codeInputs} found`);
log("shows 'verification link' messaging?", showsLink ? "✅" : "❌");
log("has Resend option?", hasResend ? "✅" : "❌");
log("no /api/auth/send-verification or /verify-code calls?", apiCalls.some(u => /send-verification|verify-code/.test(u)) ? `❌ ${apiCalls}` : "✅ none");

// 2. Gating — unverified user is bounced from /app/* back to verify-code
await pg.goto(`${BASE}/app/ai-assistant`, { waitUntil: "domcontentloaded" });
await pg.waitForTimeout(2500);
const gatedUrl = pg.url();
log("unverified access to /app/ai-assistant redirected to verify-code?", /verify-code/.test(gatedUrl) ? "✅" : `❌ (${gatedUrl})`);

// back to the verify-code waiting screen so its poller is active
await pg.goto(`${BASE}/auth/verify-code`, { waitUntil: "domcontentloaded" });
await pg.waitForTimeout(1500);

// 3. Simulate clicking the email link (Firebase sets emailVerified server-side)
const u = await auth.getUserByEmail(EMAIL);
log("emailVerified before link:", u.emailVerified);
await auth.updateUser(u.uid, { emailVerified: true });
log("→ simulated link click (emailVerified=true set via Admin)");

// 4. Poller should detect it and route into the app (onboarding, since not completed)
const landed = await pg.waitForURL(/\/auth\/onboarding|\/app(\/|$)/, { timeout: 25000 }).then(() => true).catch(() => false);
log("landed in app after verification?", landed ? `✅ ${pg.url()}` : `❌ still ${pg.url()}`);
const after = await auth.getUser(u.uid);

// cleanup
await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
await browser.close();
const pass = codeInputs === 0 && showsLink && hasResend && /verify-code/.test(gatedUrl) && landed && after.emailVerified;
log("RESULT:", pass ? "PASS ✅ (link-only, gated, lands in app)" : "CHECK ❌");
process.exit(0);

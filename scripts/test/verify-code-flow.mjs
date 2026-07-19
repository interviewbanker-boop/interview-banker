// Live verification for Issue #3 (+#1 chain): signup -> land on verify-code ->
// enter the emailed 6-digit code -> auto sign-in into the app (onboarding).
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
const EMAIL = `verify.${stamp}@ib-test.com`;
const USERNAME = "vfy_" + stamp.slice(-6);
const log = (...a) => console.log("[test]", ...a);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
await ctx.route(/recaptcha/, (r) => r.abort());
const pg = await ctx.newPage();
pg.on("console", (m) => { if (/VerifyCode|\[Auth\]|error/i.test(m.text())) log("BROWSER>", m.text()); });

log("signup", EMAIL);
await pg.goto(`${BASE}/auth/login?mode=signup`, { waitUntil: "domcontentloaded" });
await pg.getByPlaceholder("you@example.com").fill(EMAIL);
await pg.getByPlaceholder("First").fill("Verify");
await pg.getByPlaceholder("Surname").fill("Test");
await pg.getByPlaceholder("your_username").fill(USERNAME);
await pg.getByPlaceholder("Min. 8 characters with letters & numbers").fill("TestPass123!");
await pg.getByPlaceholder("Re-enter your password").fill("TestPass123!");
await pg.selectOption("select", { index: 1 });
await pg.check('input[type="checkbox"]');
await pg.waitForTimeout(1200);
await pg.locator('form button[type="submit"]').click();

// Wait until we land on verify-code
await pg.waitForURL(/\/auth\/verify-code/, { timeout: 25000 }).catch(() => {});
log("after signup URL:", pg.url());

// Look up the uid + the stored 6-digit code (written by /api/auth/send-verification step 6)
await pg.waitForTimeout(2000);
const u = await auth.getUserByEmail(EMAIL);
const codeDoc = await db.collection("verificationCodes").doc(u.uid).get();
const storedCode = codeDoc.data()?.code;
log("uid:", u.uid, "| stored code:", storedCode, "| emailVerified(before):", u.emailVerified);
if (!storedCode) { log("❌ no code stored — cannot continue"); await browser.close(); process.exit(1); }

// Enter the code (input auto-submits at 6 digits)
const input = pg.locator('input[inputmode="numeric"]');
await input.fill(storedCode);

// Expect redirect into the app funnel (onboarding, since not completed)
const landed = await pg.waitForURL(/\/auth\/onboarding|\/app(\/|$)/, { timeout: 20000 }).then(() => true).catch(() => false);
log("landed URL:", pg.url(), landed ? "✅" : "❌ did not redirect");

// Server-side truth: is the user now verified + still signed in?
const after = await auth.getUser(u.uid);
log("emailVerified(after):", after.emailVerified, after.emailVerified ? "✅" : "❌");

// signed-in check: the app funnel only lets non-guest through; presence on onboarding/app = signed in
const signedIn = /\/auth\/onboarding|\/app/.test(pg.url());
log("auto signed-in into app funnel?", signedIn ? "✅ yes" : "❌ no");

// cleanup
await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
await db.collection("verificationCodes").doc(u.uid).delete().catch(() => {});
await browser.close();
log("done. RESULT:", (landed && after.emailVerified && signedIn) ? "PASS ✅" : "FAIL ❌");
process.exit(0);

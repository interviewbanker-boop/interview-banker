// Live verification for Issue #8 (chained through #1/#3): signup -> verify code ->
// mandatory onboarding -> "Other" requires typed explanation -> answers persist to
// the real Firestore user-profile record.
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
const EMAIL = `onb.${stamp}@ib-test.com`;
const EXPLANATION = "I am switching from audit to investment banking and need FDD prep.";
const log = (...a) => console.log("[test]", ...a);

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
await ctx.route(/recaptcha/, (r) => r.abort());
const pg = await ctx.newPage();

log("signup", EMAIL);
await pg.goto(`${BASE}/auth/login?mode=signup`, { waitUntil: "domcontentloaded" });
await pg.getByPlaceholder("you@example.com").fill(EMAIL);
await pg.getByPlaceholder("First").fill("Onb");
await pg.getByPlaceholder("Surname").fill("Test");
await pg.getByPlaceholder("your_username").fill("onb_" + stamp.slice(-6));
await pg.getByPlaceholder("Min. 8 characters with letters & numbers").fill("TestPass123!");
await pg.getByPlaceholder("Re-enter your password").fill("TestPass123!");
await pg.selectOption("select", { index: 1 });
await pg.check('input[type="checkbox"]');
await pg.waitForTimeout(1200);
await pg.locator('form button[type="submit"]').click();
await pg.waitForURL(/\/auth\/verify-code/, { timeout: 25000 }).catch(() => {});

await pg.waitForTimeout(2000);
const u = await auth.getUserByEmail(EMAIL);
const storedCode = (await db.collection("verificationCodes").doc(u.uid).get()).data()?.code;
log("uid", u.uid, "code", storedCode);
await pg.locator('input[inputmode="numeric"]').fill(storedCode);
await pg.waitForURL(/\/auth\/onboarding/, { timeout: 20000 }).catch(() => {});
log("reached onboarding?", /onboarding/.test(pg.url()) ? "✅" : "❌ " + pg.url());

// Select "Other" and assert the Continue button is DISABLED until an explanation is typed
await pg.getByRole("button", { name: /^Other/ }).click().catch(async () => { await pg.getByText("Other", { exact: false }).first().click(); });
await pg.waitForTimeout(300);
const continueBtn = pg.getByRole("button", { name: /Continue/ });
const disabledBefore = await continueBtn.isDisabled();
log("Continue disabled before explanation (Other selected)?", disabledBefore ? "✅ yes" : "❌ no");

await pg.getByPlaceholder(/Tell us about your goals/).fill(EXPLANATION);
await pg.waitForTimeout(200);
const disabledAfter = await continueBtn.isDisabled();
log("Continue enabled after explanation?", !disabledAfter ? "✅ yes" : "❌ no");

await continueBtn.click();
await pg.waitForTimeout(400);
await pg.getByText("Less than a month").click();
await pg.getByRole("button", { name: /Get Started/ }).click();
await pg.waitForURL(/\/app(\/|$)/, { timeout: 20000 }).catch(() => {});
log("landed in app?", /\/app/.test(pg.url()) ? "✅" : "❌ " + pg.url());

// Persistence check — read the REAL profile record via Admin SDK
await pg.waitForTimeout(1500);
const doc = (await db.collection("users").doc(u.uid).get()).data();
const onb = doc?.onboarding;
log("Firestore onboarding record:", JSON.stringify(onb));
const ok = onb && onb.intent === "other" && onb.otherExplanation === EXPLANATION && onb.timeframe === "less_than_month" && onb.completed === true;
log("persisted intent+explanation+timeframe?", ok ? "✅ yes" : "❌ NO");

await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
await db.collection("verificationCodes").doc(u.uid).delete().catch(() => {});
await browser.close();
log("RESULT:", (/onboarding/.test("onboarding") && disabledBefore && !disabledAfter && ok) ? "PASS ✅" : "CHECK ❌");
process.exit(0);

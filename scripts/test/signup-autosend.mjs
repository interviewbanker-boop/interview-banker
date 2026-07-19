// Live verification harness for Issue #1 — auto-send verification email on Create Account.
// Drives a real signup through the browser and reports whether the post-account-creation
// handler fires the SAME send function Resend uses. reCAPTCHA script is blocked to force the
// deterministic "reCAPTCHA unavailable -> fall through" path (also the real-world #9 case).
//
// Usage: node scripts/test/signup-autosend.mjs [email] [--headed] [--resend]
import { chromium } from "playwright";

const arg = (n) => process.argv[n] && !process.argv[n].startsWith("--") ? process.argv[n] : null;
const HEADED = process.argv.includes("--headed");
const DO_RESEND = process.argv.includes("--resend");
const EMAIL = arg(2) || `ibtest.${Date.now().toString(36)}@interviewbanker-test.com`;
const PASSWORD = "TestPass123!";
const USERNAME = "ibt_" + Date.now().toString(36).slice(-6);
const BASE = "http://localhost:3000";

const log = (...a) => console.log("[test]", ...a);

const net = [];
const consoleLogs = [];

const browser = await chromium.launch({ headless: !HEADED });
const ctx = await browser.newContext();
const pg = await ctx.newPage();

// Block Google reCAPTCHA so the client falls through (recaptchaLoadFailed path)
await ctx.route(/recaptcha|gstatic\.com\/recaptcha|google\.com\/recaptcha/, (r) => {
  net.push({ blocked: true, url: r.request().url() });
  r.abort();
});

pg.on("console", (msg) => {
  const t = msg.text();
  consoleLogs.push(`${msg.type()}: ${t}`);
  if (/\[Auth\]|\[Verify\]|reCAPTCHA|verification|error/i.test(t)) log("BROWSER>", msg.type(), t);
});
pg.on("pageerror", (e) => { consoleLogs.push("pageerror: " + e.message); log("PAGEERROR>", e.message); });

// Capture the interesting API responses
pg.on("response", async (res) => {
  const url = res.url();
  if (/\/api\/auth\/(send-verification|verify-recaptcha|check-username|verify-code)/.test(url)) {
    let body = "";
    try { body = await res.text(); } catch {}
    net.push({ url: url.replace(BASE, ""), status: res.status(), body: body.slice(0, 500) });
    log("API>", res.status(), url.replace(BASE, ""), "->", body.slice(0, 300));
  }
});

log("email:", EMAIL, "| username:", USERNAME);
log("navigating to signup...");
await pg.goto(`${BASE}/auth/login?mode=signup`, { waitUntil: "domcontentloaded" });

// Fill the form (placeholders are unique per field)
await pg.getByPlaceholder("you@example.com").fill(EMAIL);
await pg.getByPlaceholder("First").fill("Test");
await pg.getByPlaceholder("Surname").fill("User");
await pg.getByPlaceholder("your_username").fill(USERNAME);
await pg.getByPlaceholder("Min. 8 characters with letters & numbers").fill(PASSWORD);
await pg.getByPlaceholder("Re-enter your password").fill(PASSWORD);
await pg.selectOption("select", { label: "United States" }).catch(async () => {
  // fallback: pick the 2nd option (first is placeholder)
  await pg.selectOption("select", { index: 1 });
});
await pg.check('input[type="checkbox"]');

log("waiting for username check to settle...");
await pg.waitForTimeout(1500);

const submitBtn = pg.locator('form button[type="submit"]');
log("submit disabled?", await submitBtn.isDisabled());

log(">>> clicking Create Account");
const clickT = Date.now();
await submitBtn.click();

// Watch for up to 20s for the auto-send sequence
await pg.waitForTimeout(20000);
log(`(waited ${Math.round((Date.now()-clickT)/1000)}s after click)  current URL:`, pg.url());

// Did the auto-send API fire?
const autoSend = net.find((n) => n.url && n.url.includes("/api/auth/send-verification"));
log("AUTO-SEND /send-verification fired?", !!autoSend, autoSend ? `(status ${autoSend.status})` : "");

if (DO_RESEND && /verify-code/.test(pg.url())) {
  log(">>> now clicking Resend for comparison");
  net.length = 0;
  await pg.getByText(/resend/i).click().catch(() => log("resend button not found"));
  await pg.waitForTimeout(8000);
  const resend = net.find((n) => n.url && n.url.includes("/api/auth/send-verification"));
  log("RESEND /send-verification fired?", !!resend, resend ? `(status ${resend.status})` : "");
}

log("=== SUMMARY ===");
log("blocked recaptcha requests:", net.filter((n) => n.blocked).length || "(counted separately)");
console.log(JSON.stringify({ email: EMAIL, url: pg.url(), api: net.filter((n) => !n.blocked) }, null, 2));

await browser.close();
log("done.");

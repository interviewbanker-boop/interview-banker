// Issue #9 verify — after the loader fix, submitting the form should actually LOAD
// reCAPTCHA (window.grecaptcha defined) quickly, instead of hitting the 8s timeout and
// falsely showing "failed to load".
import { chromium } from "playwright";
const BASE = "http://localhost:3000";
const log = (...a) => console.log("[test]", ...a);
const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext();
const pg = await ctx.newPage();
const reqs = [];
pg.on("request", (r) => { if (/recaptcha/.test(r.url())) reqs.push(`→ REQ ${r.url().slice(0, 70)}`); });
pg.on("response", (r) => { if (/recaptcha/.test(r.url())) reqs.push(`✓ ${r.status()} ${r.url().slice(0, 70)}`); });
pg.on("requestfailed", (r) => { if (/recaptcha/.test(r.url())) reqs.push(`✗ FAILED ${r.failure()?.errorText} ${r.url().slice(0, 60)}`); });
pg.on("console", (m) => { if (/recaptcha/i.test(m.text())) console.log("[browser]", m.text()); });

await pg.goto(`${BASE}/auth/login`, { waitUntil: "domcontentloaded" });
// Sign-in form with dummy creds — exercises getRecaptchaToken WITHOUT creating an account.
await pg.getByPlaceholder("you@example.com").fill("nobody.diag@example.com");
await pg.getByPlaceholder("Enter your password").fill("whatever123");
const t0 = Date.now();
await pg.locator('form button[type="submit"]').click();
// Wait for reCAPTCHA to resolve (should be quick now, NOT ~8s)
await pg.waitForFunction(() => typeof window.grecaptcha !== "undefined", { timeout: 12000 }).catch(() => {});
const loadMs = Date.now() - t0;
await pg.waitForTimeout(1500);

const scriptTag = await pg.evaluate(() => { const s = document.querySelector('script[src*="recaptcha"]'); return s ? s.getAttribute("src")?.slice(0, 70) : null; });
log("appended <script> tag:", scriptTag || "❌ none (loader not entered)");
const grecaptcha = await pg.evaluate(() => typeof window.grecaptcha);
const bodyText = (await pg.locator("body").innerText()).replace(/\s+/g, " ");
const falseFailure = /didn't load|couldn't load|failed to load|security check unavailable/i.test(bodyText);

log("reCAPTCHA requests observed:", reqs.length);
reqs.forEach((r) => log("  " + r));
log("window.grecaptcha:", grecaptcha, grecaptcha !== "undefined" ? "✅ loaded" : "❌ not loaded");
log(`grecaptcha became available in ~${loadMs}ms`, loadMs < 7000 ? "✅ (no 8s timeout)" : "❌ (looks like the old timeout)");
log("shows false 'failed to load' message?", falseFailure ? "❌ yes" : "✅ no");
log("RESULT:", (grecaptcha !== "undefined" && loadMs < 7000) ? "PASS ✅ (loader fixed)" : "CHECK");

await browser.close();
process.exit(0);

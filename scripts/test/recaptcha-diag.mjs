// Issue #9 — capture the ACTUAL browser network error for the reCAPTCHA script, and
// test whether Google's own reCAPTCHA endpoints load on this machine/network.
import { chromium } from "playwright";
const BASE = "http://localhost:3000";
const log = (...a) => console.log("[diag]", ...a);
const browser = await chromium.launch({ headless: true });

async function probe(label, url, isAppPage) {
  const ctx = await browser.newContext();
  const pg = await ctx.newPage();
  const failures = [];
  const responses = [];
  pg.on("requestfailed", (r) => { const u = r.url(); if (/recaptcha|gstatic/.test(u)) failures.push(`${u.slice(0,80)} → ${r.failure()?.errorText}`); });
  pg.on("response", (r) => { const u = r.url(); if (/recaptcha|gstatic/.test(u)) responses.push(`${r.status()} ${u.slice(0,80)}`); });
  try {
    const resp = await pg.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    log(`\n=== ${label} === (HTTP ${resp?.status?.() ?? "?"})`);
  } catch (e) {
    log(`\n=== ${label} === NAV ERROR: ${e.message.split("\n")[0]}`);
  }
  await pg.waitForTimeout(isAppPage ? 9000 : 3000); // app waits up to 8s for the script
  if (isAppPage) {
    const state = await pg.evaluate(() => ({ grecaptcha: typeof window.grecaptcha, failedFlagText: document.body.innerText.includes("Security") }));
    log("  window.grecaptcha:", state.grecaptcha);
  }
  responses.forEach((r) => log("  response:", r));
  failures.forEach((f) => log("  ⚠️ requestfailed:", f));
  if (!responses.length && !failures.length) log("  (no recaptcha/gstatic requests observed)");
  await ctx.close();
}

// 1. Our signup page (reCAPTCHA NOT blocked) — what actually happens on load?
await probe("App signup page (real reCAPTCHA)", `${BASE}/auth/login?mode=signup`, true);
// 2. Google's reCAPTCHA script directly
await probe("Google reCAPTCHA api.js directly", "https://www.google.com/recaptcha/api.js?render=explicit", false);
// 3. Google's own reCAPTCHA demo page
await probe("Google reCAPTCHA demo page", "https://www.google.com/recaptcha/api2/demo", false);

await browser.close();
process.exit(0);

// Live verification for Issue #6 (a) difficulty wiring + (b) notification toggle persistence.
import { chromium } from "playwright";
const BASE = "http://localhost:3000";
const log = (...a) => console.log("[test]", ...a);
const browser = await chromium.launch({ headless: true });

// ── (b) Notification toggle persists to the shared source emailService reads ──
{
  const ctx = await browser.newContext();
  await ctx.route(/recaptcha/, (r) => r.abort());
  const pg = await ctx.newPage();
  await pg.goto(`${BASE}/app/settings/general`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(1500);
  // Marketing Emails is the 4th notification toggle (default OFF). Turn it ON, save.
  const boxes = pg.locator('section:has-text("Notifications") input[type="checkbox"]');
  await boxes.nth(3).check({ force: true });
  await pg.getByRole("button", { name: /Save Changes/ }).click();
  await pg.waitForTimeout(800);
  const onVal = await pg.evaluate(() => JSON.parse(localStorage.getItem("ib_user_settings") || "{}")?.notifications?.marketing);
  // Turn it OFF, save.
  await boxes.nth(3).uncheck({ force: true });
  await pg.getByRole("button", { name: /Save Changes/ }).click();
  await pg.waitForTimeout(800);
  const offVal = await pg.evaluate(() => JSON.parse(localStorage.getItem("ib_user_settings") || "{}")?.notifications?.marketing);
  log("(b) marketing toggle ON persisted true?", onVal === true ? "✅" : `❌ (${onVal})`);
  log("(b) marketing toggle OFF persisted false?", offVal === false ? "✅ (emailService will suppress)" : `❌ (${offVal})`);
  await ctx.close();
}

// ── (a) Saved difficulty preference changes Self-Test question selection ──
{
  const ctx = await browser.newContext();
  await ctx.route(/recaptcha/, (r) => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem("ib_subscription", JSON.stringify({ status: "active", plan: "pro" })); // unlock difficulty
    localStorage.setItem("ib_user_settings", JSON.stringify({ preferences: { difficulty: "VP", targetLevel: "VP", language: "English", targetIndustry: "Investment Banking" }, notifications: {} }));
  });
  const pg = await ctx.newPage();
  await pg.goto(`${BASE}/app/self-test`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(1500);
  // VP maps to "Hard" -> the "High Risk" button should be the active one (bg-primary).
  const highRisk = pg.getByRole("button", { name: "High Risk" });
  const cls = await highRisk.getAttribute("class");
  const active = /bg-primary/.test(cls || "");
  const countText = (await pg.locator("text=/questions match your filters/").first().textContent().catch(() => "")) || "";
  log("(a) Self-Test prefilled difficulty=Hard from pref (VP)?", active ? "✅ yes" : "❌ no");
  log("(a) filter count line:", countText.trim().slice(0, 60));
  await ctx.close();
}

await browser.close();
process.exit(0);

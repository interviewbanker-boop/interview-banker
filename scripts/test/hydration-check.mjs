// Detect React hydration mismatches on key pages by capturing console output.
import { chromium } from "playwright";
const BASE = "http://localhost:3000";
const PAGES = ["/app/subscription", "/app", "/app/settings/general", "/auth/login?mode=signup", "/app/self-test", "/app/resources", "/app/exams", "/app/interviews", "/app/recruitment-progress", "/app/invites", "/app/settings/profile", "/app/ai-assistant"];
const RX = /hydrat|did not match|server rendered|server-rendered|Text content does not match|Warning: Prop|mismatch/i;

const browser = await chromium.launch({ headless: true });
for (const path of PAGES) {
  const ctx = await browser.newContext();
  await ctx.route(/recaptcha/, (r) => r.abort());
  const pg = await ctx.newPage();
  const hits = [];
  pg.on("console", (m) => { const t = m.text(); if (RX.test(t)) hits.push(`${m.type()}: ${t.slice(0, 300)}`); });
  pg.on("pageerror", (e) => { if (RX.test(e.message)) hits.push("pageerror: " + e.message.slice(0, 300)); });
  await pg.goto(`${BASE}${path}`, { waitUntil: "networkidle" }).catch(() => {});
  await pg.waitForTimeout(2500);
  console.log(`\n=== ${path} ===`);
  if (hits.length === 0) console.log("  ✅ no hydration warnings");
  else hits.forEach((h) => console.log("  ⚠️ " + h));
  await ctx.close();
}
await browser.close();
process.exit(0);

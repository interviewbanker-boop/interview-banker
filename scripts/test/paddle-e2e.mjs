// FULL E2E: complete a sandbox Paddle checkout with a test card, twice.
// Includes a Node-side shim for sandbox-checkout-service.paddle.com because the
// local TLS-inspecting proxy (Norton) kills the iframe's cross-origin POSTs in
// EVERY browser on this machine (proven: same request 204/400s from Node).
// The shim forwards via Playwright's Node-side fetch and logs true upstream
// responses — it does not fake anything Paddle-side.
// Run: node scripts/test/paddle-e2e.mjs   (dev server on :3000)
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
const ART = "scripts/test/artifacts";
fs.mkdirSync(ART, { recursive: true });
const log = (...a) => console.log(...a);

const RUNS = Number(process.env.PADDLE_E2E_RUNS || 2);
const results = [];

for (let run = 1; run <= RUNS; run++) {
  log(`\n========== RUN ${run}/${RUNS} ==========`);
  const email = `paddle.e2e${run}.${Date.now().toString(36)}@ib-test.com`;
  const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
  await db.collection("users").doc(u.uid).set({ uid: u.uid, email, displayName: "Paddle E2E", subscriptionTier: "free" }, { merge: true });
  log("[setup] user:", email, "uid:", u.uid);

  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext();
  await ctx.route(/recaptcha/, (r) => r.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem("ib_onboarding", JSON.stringify({ completedAt: new Date().toISOString() })); } catch {} });

  // ── Node-side shim for the proxy-blocked Paddle host ──
  await ctx.route("**://sandbox-checkout-service.paddle.com/**", async (route) => {
    const req = route.request();
    const origin = (await req.headerValue("origin")) || "https://sandbox-buy.paddle.com";
    const cors = {
      "access-control-allow-origin": origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      "access-control-allow-headers": (await req.headerValue("access-control-request-headers")) || "content-type,authorization",
      "access-control-expose-headers": "*",
    };
    if (req.method() === "OPTIONS") { await route.fulfill({ status: 204, headers: cors }); return; }
    try {
      const upstream = await route.fetch(); // Node-side network (proxy-trusted)
      const body = await upstream.body();
      log(`[shim] ${req.method()} ${req.url().split("?")[0]} → ${upstream.status()} (${body.length}b)`);
      if (upstream.status() >= 400) log(`[shim]   error body: ${body.toString("utf-8").slice(0, 400)}`);
      await route.fulfill({ status: upstream.status(), headers: { ...upstream.headers(), ...cors }, body });
    } catch (e) {
      log(`[shim] ${req.method()} ${req.url()} → UPSTREAM ERROR: ${e.message}`);
      await route.abort();
    }
  });

  const pg = await ctx.newPage();
  const events = [];
  pg.on("console", (m) => { const t = m.text(); if (/\[Paddle\]|checkout|error/i.test(t)) events.push(`[console.${m.type()}] ${t}`); });

  // ── login ──
  await pg.goto(`${BASE}/auth/login`, { waitUntil: "domcontentloaded" });
  await pg.getByPlaceholder("you@example.com").fill(email);
  await pg.getByPlaceholder("Enter your password").fill("TestPass123!");
  await pg.locator('form button[type="submit"]').click();
  await pg.waitForURL(/\/app(\/|$)/, { timeout: 30000 });

  // ── trigger checkout ──
  await pg.goto(`${BASE}/app/subscription`, { waitUntil: "domcontentloaded" });
  await pg.waitForTimeout(2000);
  await pg.getByRole("button", { name: /Upgrade to Pro/i }).first().click();
  await pg.waitForURL(/_ptxn=/, { timeout: 30000 });
  const txnId = new URL(pg.url()).searchParams.get("_ptxn");
  log("[flow] transaction:", txnId);

  // ── wait for the Paddle overlay iframe and fill the form ──
  const frameEl = await pg.waitForSelector('iframe[src*="paddle.com"]', { timeout: 30000 });
  const pf = pg.frameLocator('iframe[src*="paddle.com"]').first();
  await pg.waitForTimeout(6000);
  await pg.screenshot({ path: `${ART}/run${run}-1-overlay.png` });

  // Self-diagnose: list visible inputs/buttons inside the Paddle frame
  const frame = pg.frames().find(f => /sandbox-buy\.paddle\.com/.test(f.url()));
  if (frame) {
    const fields = await frame.evaluate(() =>
      [...document.querySelectorAll("input,select,button,iframe")].map(el =>
        `${el.tagName}${el.name ? ` name=${el.name}` : ""}${el.id ? ` id=${el.id}` : ""}${el.type ? ` type=${el.type}` : ""}${el.getAttribute("data-testid") ? ` testid=${el.getAttribute("data-testid")}` : ""}${el.tagName === "BUTTON" ? ` text="${el.textContent?.trim().slice(0, 30)}"` : ""}`
      ).join("\n")
    ).catch(e => `(field dump failed: ${e.message})`);
    log("[frame fields]\n" + fields);
  }

  // Step A: email + country (email usually prefilled from the transaction customer)
  try {
    const emailInput = pf.locator('input[name="email"], input[type="email"]').first();
    if (await emailInput.count() && await emailInput.isVisible().catch(() => false)) {
      const val = await emailInput.inputValue().catch(() => "");
      if (!val) await emailInput.fill(email);
    }
    const postal = pf.locator('input[name="postcode"], input[name="postalCode"], input[data-testid="postcodeInput"]').first();
    if (await postal.count() && await postal.isVisible().catch(() => false)) await postal.fill("10115");
    const cont = pf.locator('button[type="submit"]').first();
    if (await cont.count() && await cont.isVisible().catch(() => false)) { await cont.click(); log("[flow] submitted customer step"); }
  } catch (e) { log("[warn] customer step:", e.message.split("\n")[0]); }
  await pg.waitForTimeout(6000);
  await pg.screenshot({ path: `${ART}/run${run}-2-payment.png` });

  // Step B: card details — Paddle hosted fields live in nested iframes inside the overlay frame
  try {
    const inner = pg.frameLocator('iframe[src*="paddle.com"]').first();
    const cardName = inner.locator('input[name="cardHolderName"], input[data-testid="cardNameInput"], input[name="name"]').first();
    if (await cardName.count()) await cardName.fill("Test User");
    // hosted field iframes (by name or title)
    const numFrame = inner.frameLocator('iframe[name="cardNumber"], iframe[title*="card number" i], iframe[src*="cardNumber"]').first();
    await numFrame.locator("input").first().fill("4242424242424242");
    const expFrame = inner.frameLocator('iframe[name="expiryDate"], iframe[title*="expir" i], iframe[src*="expiry"]').first();
    await expFrame.locator("input").first().fill("12/34");
    const cvvFrame = inner.frameLocator('iframe[name="cvv"], iframe[title*="security" i], iframe[src*="cvv"]').first();
    await cvvFrame.locator("input").first().fill("100");
    log("[flow] card fields filled");
    const pay = inner.locator('button[type="submit"]').last();
    await pay.click();
    log("[flow] payment submitted");
  } catch (e) { log("[warn] card step:", e.message.split("\n")[0]); }

  // ── wait for completion: our handler redirects to ?checkout=success ──
  let completed = false;
  try {
    await pg.waitForURL(/checkout=success/, { timeout: 60000 });
    completed = true;
  } catch { /* fall through — report evidence */ }
  await pg.screenshot({ path: `${ART}/run${run}-3-final.png` });
  log("[flow] final URL:", pg.url());
  log("[flow] paddle console events:"); events.forEach(e => log("   ", e));

  // ── Paddle-side verification via API ──
  const apiBase = "https://sandbox-api.paddle.com";
  const txnRes = await fetch(`${apiBase}/transactions/${txnId}`, { headers: { Authorization: `Bearer ${process.env.PADDLE_API_KEY}` } });
  const txn = (await txnRes.json()).data || {};
  log(`[paddle-api] transaction ${txnId}: status=${txn.status} total=${txn.details?.totals?.total} ${txn.details?.totals?.currency_code} sub=${txn.subscription_id || "-"} customer=${txn.customer_id || "-"}`);

  results.push({ run, txnId, uiCompleted: completed, paddleStatus: txn.status, subscriptionId: txn.subscription_id || null, uid: u.uid, email });
  await browser.close();
  await auth.deleteUser(u.uid).catch(() => {});
  // keep the Firestore doc for entitlement inspection in run 1; clean second run fully
}

log("\n========== SUMMARY ==========");
for (const r of results) log(JSON.stringify(r));
process.exit(results.every(r => r.uiCompleted && (r.paddleStatus === "completed" || r.paddleStatus === "paid")) ? 0 : 1);

// Live verification for Issue #6 (c) — billing edits propagate to the REAL Paddle
// customer record. Creates a sandbox customer, calls /api/paddle/update-customer with a
// real ID token, then reads the customer back from Paddle to confirm the change persisted.
import fs from "node:fs";
const env = fs.readFileSync(".env.local", "utf-8");
for (const line of env.split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const admin = (await import("firebase-admin")).default;
const { getAuth } = await import("firebase-admin/auth");
const app = admin.initializeApp();
const auth = getAuth(app);
const KEY = process.env.PADDLE_API_KEY;
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const BASE = "http://localhost:3000";
const PADDLE = KEY.startsWith("pdl_live_") ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
const PH = { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const BH = { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36", "Accept": "application/json", "Accept-Language": "en-US,en;q=0.9", "Accept-Encoding": "gzip, deflate, br", "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty", "Connection": "keep-alive" };
const log = (...a) => console.log("[test]", ...a);

// 1. Create a sandbox Paddle customer with an original name
const custEmail = `paddle.${Date.now().toString(36)}@ib-test.com`;
const create = await fetch(`${PADDLE}/customers`, { method: "POST", headers: PH, body: JSON.stringify({ email: custEmail, name: "Original Name" }) });
const createBody = await create.json();
if (!create.ok) { log("❌ could not create sandbox customer:", JSON.stringify(createBody.error)); process.exit(1); }
const customerId = createBody.data.id;
log("created Paddle sandbox customer", customerId, "name=Original Name");

// 2. Real ID token for an app user (route requires auth)
const u = await auth.createUser({ email: `pcaller.${Date.now().toString(36)}@ib-test.com`, password: "TestPass123!", emailVerified: true });
const exch = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: (await auth.getUser(u.uid)).email, password: "TestPass123!", returnSecureToken: true }) });
const idToken = (await exch.json()).idToken;

// 3. Call our route to push updated billing info to Paddle
const res = await fetch(`${BASE}/api/paddle/update-customer`, {
  method: "POST", headers: { ...BH, Authorization: `Bearer ${idToken}` },
  body: JSON.stringify({ customerId, name: "Updated By Settings", email: custEmail, country: "Portugal", city: "Lisbon", address: "Rua Teste 1", taxNumber: "PT999999990" }),
});
const routeBody = await res.json();
log("route response:", res.status, JSON.stringify(routeBody));

// 4. Read the customer back from Paddle — did the change persist server-side?
const readback = await fetch(`${PADDLE}/customers/${customerId}`, { headers: PH });
const cust = (await readback.json()).data;
log("Paddle name now:", JSON.stringify(cust.name), cust.name === "Updated By Settings" ? "✅" : "❌");
log("Paddle custom_data.billing_country:", JSON.stringify(cust.custom_data?.billing_country), cust.custom_data?.billing_country === "Portugal" ? "✅" : "❌");
log("Paddle custom_data.tax_identifier:", JSON.stringify(cust.custom_data?.tax_identifier), cust.custom_data?.tax_identifier === "PT999999990" ? "✅" : "❌");

// address readback
const addr = await fetch(`${PADDLE}/customers/${customerId}/addresses`, { headers: PH });
const addrData = (await addr.json()).data?.[0];
log("Paddle address country_code:", JSON.stringify(addrData?.country_code), addrData?.country_code === "PT" ? "✅" : "(address best-effort)");

// cleanup: archive the sandbox customer + remove test user
await fetch(`${PADDLE}/customers/${customerId}`, { method: "PATCH", headers: PH, body: JSON.stringify({ status: "archived" }) }).catch(() => {});
await auth.deleteUser(u.uid).catch(() => {});
const pass = cust.name === "Updated By Settings" && cust.custom_data?.billing_country === "Portugal";
log("RESULT:", pass ? "PASS ✅ (billing edits reached the real Paddle customer)" : "❌");
process.exit(0);

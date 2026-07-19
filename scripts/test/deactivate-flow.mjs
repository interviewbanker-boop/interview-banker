// Live verification for Issue #2 — the deactivate + recover path the Danger Zone button calls.
// Creates a real user WITHOUT a Firestore doc (to prove set(merge) creates it), mints a
// real ID token, calls /api/users/delete, verifies deactivation persisted, then recovers.
import fs from "node:fs";
const env = fs.readFileSync(".env.local", "utf-8");
for (const line of env.split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }

const admin = (await import("firebase-admin")).default;
const { getFirestore } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
const app = admin.initializeApp();
const db = getFirestore(app, process.env.FIREBASE_DATABASE_ID || "interviewbanker");
const auth = getAuth(app);
const API_KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const BASE = "http://localhost:3000";

// Browser-like headers so the site-hardening middleware (getBotScore>=90) doesn't
// block the header-less Node request. A real browser always sends these.
const BH = {
  "Content-Type": "application/json",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Sec-Fetch-Site": "same-origin", "Sec-Fetch-Mode": "cors", "Sec-Fetch-Dest": "empty",
  "Connection": "keep-alive", "Upgrade-Insecure-Requests": "1",
};
const email = `deactivate.${Date.now().toString(36)}@ib-test.com`;
const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: true });
console.log("[setup] created user", u.uid, email, "(no Firestore doc yet)");

// Get a real ID token via email/password sign-in (Identity Toolkit REST — API key only)
const exch = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password: "TestPass123!", returnSecureToken: true }),
});
const exchBody = await exch.json();
const idToken = exchBody.idToken;
console.log("[setup] obtained ID token:", idToken ? "✅" : "❌ " + JSON.stringify(exchBody));

// 1. Call the delete route exactly like the button does
const del = await fetch(`${BASE}/api/users/delete`, { method: "POST", headers: { ...BH, Authorization: `Bearer ${idToken}` } });
const delBody = await del.json();
console.log("\n[test] POST /api/users/delete ->", del.status, JSON.stringify(delBody));

// 2. Verify Firestore doc was CREATED with the deletion record (set merge on missing doc)
const doc = (await db.collection("users").doc(u.uid).get()).data();
console.log("[verify] Firestore deletion record persisted?", doc?.deletion?.status === "pending_deletion" ? "✅ yes" : "❌ NO", "->", JSON.stringify(doc?.deletion || null));

// 3. Verify Auth user disabled
const rec = await auth.getUser(u.uid);
console.log("[verify] Auth user disabled?", rec.disabled ? "✅ yes" : "❌ NO");

// 4. Recover
const rec2 = await fetch(`${BASE}/api/users/recover`, { method: "POST", headers: { ...BH }, body: JSON.stringify({ email }) });
const recBody = await rec2.json();
console.log("\n[test] POST /api/users/recover ->", rec2.status, JSON.stringify(recBody));
const recDoc = (await db.collection("users").doc(u.uid).get()).data();
const recAuth = await auth.getUser(u.uid);
console.log("[verify] deletion flag cleared?", recDoc?.deletion == null ? "✅ yes" : "❌ NO");
console.log("[verify] Auth user re-enabled?", !recAuth.disabled ? "✅ yes" : "❌ NO");

// cleanup
await auth.deleteUser(u.uid).catch(() => {});
await db.collection("users").doc(u.uid).delete().catch(() => {});
console.log("\n[cleanup] removed test user");
process.exit(0);

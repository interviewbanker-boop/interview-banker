// Live verification for Issue #2 — automated purge after grace period.
// Creates an EXPIRED and a NOT-YET-EXPIRED pending_deletion account, calls the
// purge endpoint, and asserts only the expired one is permanently removed.
import fs from "node:fs";
const env = fs.readFileSync(".env.local", "utf-8");
for (const line of env.split("\n")) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }

const admin = (await import("firebase-admin")).default;
const { getFirestore } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
const app = admin.initializeApp();
const db = getFirestore(app, process.env.FIREBASE_DATABASE_ID || "interviewbanker");
const auth = getAuth(app);
const SECRET = process.env.CRON_SECRET;
const BASE = "http://localhost:3000";

const stamp = Date.now().toString(36);
const expiredEmail = `purge.expired.${stamp}@ib-test.com`;
const futureEmail = `purge.future.${stamp}@ib-test.com`;

async function mkUser(email, gracePeriodEnds) {
  const u = await auth.createUser({ email, password: "TestPass123!", emailVerified: false });
  await db.collection("users").doc(u.uid).set({
    uid: u.uid, email, displayName: "Purge Test", username: "purge_" + stamp,
    deletion: { deletedAt: new Date().toISOString(), gracePeriodEnds, status: "pending_deletion", email },
    deactivatedAt: new Date().toISOString(),
  });
  return u.uid;
}

const yesterday = new Date(Date.now() - 86400000).toISOString();
const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString();

console.log("[setup] creating expired + future pending_deletion users...");
const expiredUid = await mkUser(expiredEmail, yesterday);
const futureUid = await mkUser(futureEmail, nextMonth);
// give the expired user a subcollection doc to prove cleanup
await db.collection("users").doc(expiredUid).collection("interviews").doc("i1").set({ score: 88, at: Date.now() });
console.log("  expiredUid =", expiredUid, "\n  futureUid  =", futureUid);

// 1. unauthorized attempt -> 401
const unauth = await fetch(`${BASE}/api/cron/purge-deletions`, { method: "POST" });
console.log("\n[test] no-secret call -> HTTP", unauth.status, unauth.status === 401 ? "✅ blocked" : "❌ NOT blocked");

// 2. authorized purge
const res = await fetch(`${BASE}/api/cron/purge-deletions`, { method: "POST", headers: { Authorization: `Bearer ${SECRET}` } });
const body = await res.json();
console.log("[test] authorized purge -> HTTP", res.status);
console.log("  response:", JSON.stringify(body));

// 3. verify expired user GONE from Auth
let expiredAuthGone = false;
try { await auth.getUser(expiredUid); } catch (e) { expiredAuthGone = String(e.message).includes("no user record") || e.code === "auth/user-not-found"; }
console.log("\n[verify] expired Auth user deleted?", expiredAuthGone ? "✅ yes" : "❌ NO");

// 4. verify future user STILL present
let futureAuthPresent = false;
try { const fu = await auth.getUser(futureUid); futureAuthPresent = !!fu; } catch {}
console.log("[verify] future Auth user preserved?", futureAuthPresent ? "✅ yes" : "❌ NO");

// 5. verify expired Firestore doc anonymized, subcollection gone
const eDoc = (await db.collection("users").doc(expiredUid).get()).data();
const subSnap = await db.collection("users").doc(expiredUid).collection("interviews").get();
console.log("[verify] expired doc anonymized?", (eDoc?.anonymized === true && eDoc?.email === null) ? "✅ yes" : "❌ NO", "->", JSON.stringify({ anonymized: eDoc?.anonymized, email: eDoc?.email, status: eDoc?.deletion?.status }));
console.log("[verify] expired subcollection cleared?", subSnap.empty ? "✅ yes" : `❌ NO (${subSnap.size} left)`);

// 6. verify future doc untouched
const fDoc = (await db.collection("users").doc(futureUid).get()).data();
console.log("[verify] future doc untouched?", (fDoc?.email === futureEmail && !fDoc?.anonymized) ? "✅ yes" : "❌ NO");

// cleanup: remove the future test user + its doc (expired already purged)
await auth.deleteUser(futureUid).catch(() => {});
await db.collection("users").doc(futureUid).delete().catch(() => {});
await db.collection("users").doc(expiredUid).delete().catch(() => {});
console.log("\n[cleanup] removed test artifacts");
process.exit(0);

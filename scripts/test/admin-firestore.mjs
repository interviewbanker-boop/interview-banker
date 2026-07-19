// Isolate the Admin SDK Firestore "5 NOT_FOUND" error outside Next.js.
import "dotenv/config";
import fs from "node:fs";

// Load .env.local manually (no dotenv dep guaranteed)
try {
  const env = fs.readFileSync(".env.local", "utf-8");
  for (const line of env.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {}

const admin = (await import("firebase-admin")).default;
const { getFirestore } = await import("firebase-admin/firestore");

console.log("GOOGLE_APPLICATION_CREDENTIALS =", process.env.GOOGLE_APPLICATION_CREDENTIALS);
console.log("FIREBASE_ADMIN_SDK_PATH =", process.env.FIREBASE_ADMIN_SDK_PATH);
console.log("NEXT_PUBLIC_FIREBASE_PROJECT_ID =", process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);

// Init exactly like the app (Path 1: GOOGLE_APPLICATION_CREDENTIALS)
const app = admin.initializeApp();
console.log("Admin app projectId =", app.options.projectId ?? "(from ADC/SA)");

// Try to read the SA project id
try {
  const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.FIREBASE_ADMIN_SDK_PATH;
  if (saPath && fs.existsSync(saPath)) {
    const sa = JSON.parse(fs.readFileSync(saPath, "utf-8"));
    console.log("Service account project_id =", sa.project_id, "| client_email =", sa.client_email);
  } else {
    console.log("SA file not found at:", saPath);
  }
} catch (e) { console.log("SA read error:", e.message); }

const db = getFirestore(app);
console.log("databaseId =", db._databaseId?.database ?? "(default)");

// Trivial write test
try {
  console.log("\n>>> attempting write to _diagnostic/ping ...");
  await db.collection("_diagnostic").doc("ping").set({ at: Date.now() });
  console.log("✅ WRITE SUCCEEDED — Firestore is reachable");
  const snap = await db.collection("_diagnostic").doc("ping").get();
  console.log("✅ READ back:", JSON.stringify(snap.data()));
} catch (e) {
  console.log("❌ WRITE FAILED");
  console.log("   code:", e.code);
  console.log("   message:", JSON.stringify(e.message));
  console.log("   details:", e.details);
}

// Try named database "(default)" explicitly and also list via REST if possible
process.exit(0);

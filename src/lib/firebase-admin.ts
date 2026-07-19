// ============================================================
// InterviewBanker — Firebase Admin SDK (Graceful Degradation)
// Uses dynamic import(). Falls back gracefully when not installed.
// Run: npm install firebase-admin
// ============================================================
/* eslint-disable @typescript-eslint/no-explicit-any -- this module is a dynamic import()
   graceful-degradation layer; the firebase-admin SDK surfaces are intentionally untyped. */

let adminApp: any = null;
let adminAuth: any = null;
let adminDb: any = null;
const adminStorage: any = null;
let isAdminAvailable = false;
let initAttempted = false;

export async function ensureAdmin(): Promise<boolean> {
  // If already successfully initialized, return immediately
  if (isAdminAvailable) return true;
  // Reset failed attempt flag to allow retry
  if (initAttempted) {
    initAttempted = false;
  }
  initAttempted = true;

  try {
    // Firebase Admin SDK v14+ — dynamic import returns module namespace
    const adminMod = await import("firebase-admin");
    // `admin` is available as the default export or directly on the module
    const admin = (adminMod as any).default || adminMod;
    const fs = await import("fs");

    // Path 1: GOOGLE_APPLICATION_CREDENTIALS env var — simplest, most reliable
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS && !adminApp) {
      adminApp = admin.initializeApp();
      console.log("[Firebase Admin] ✅ Initialized via GOOGLE_APPLICATION_CREDENTIALS");
    }

    // Path 2: JSON service account file — read and pass to cert()
    const sdkPath = process.env.FIREBASE_ADMIN_SDK_PATH;
    if (!adminApp && sdkPath) {
      const p = await import("path");
      const fullPath = p.resolve(sdkPath);
      console.log("[Firebase Admin] Trying service account at:", fullPath);
      if (fs.existsSync(fullPath)) {
        const raw = fs.readFileSync(fullPath, "utf-8");
        const sa = JSON.parse(raw);
        // Pass the full service account object to cert() — this IS the standard pattern
        try {
          adminApp = admin.initializeApp({
            credential: (admin.credential || (admin as any).credential)?.cert(sa),
          });
          console.log("[Firebase Admin] ✅ Initialized from JSON file");
        } catch (e) {
          console.error("[Firebase Admin] JSON cert failed, trying GOOGLE_APPLICATION_CREDENTIALS env:", e);
        }
      }
    }

    // Path 3: Cloud Functions / production
    if (!adminApp && (process.env.FIREBASE_CONFIG || process.env.K_SERVICE)) {
      adminApp = admin.initializeApp();
    }

    if (!adminApp) {
      console.warn("[Firebase Admin] No credentials configured — some features unavailable");
      return false;
    }

    // This project has NO "(default)" Firestore DB — it is named via
    // FIREBASE_DATABASE_ID (e.g. "interviewbanker"). Passing the wrong/default
    // id makes every Admin Firestore op fail with "5 NOT_FOUND".
    const dbId = process.env.FIREBASE_DATABASE_ID || undefined;
    const getDb = (getFn: any, appArg: any) => (dbId ? getFn?.(appArg, dbId) : getFn?.(appArg));

    // firebase-admin v14: sub-services are imported from submodules
    try {
      const authMod = await import("firebase-admin/auth");
      const fsMod = await import("firebase-admin/firestore");
      adminAuth = (authMod as any).getAuth?.(adminApp) || (authMod as any).default?.getAuth?.(adminApp);
      adminDb = getDb((fsMod as any).getFirestore, adminApp) || getDb((fsMod as any).default?.getFirestore, adminApp);
    } catch {
      // Fallback: try the default export
      const ns = (adminMod as any).default || adminMod;
      adminAuth = ns.auth?.() || ns.getAuth?.(adminApp);
      adminDb = ns.getFirestore ? getDb(ns.getFirestore, adminApp) : ns.firestore?.();
    }
    console.log("[Firebase Admin] Auth:", !!adminAuth, "Firestore:", !!adminDb);
    isAdminAvailable = !!adminAuth && !!adminDb;
    if (isAdminAvailable) {
      console.log("[Firebase Admin] ✅ Fully initialized");
    } else {
      console.warn("[Firebase Admin] ⚠️ App initialized but auth/firestore unavailable");
    }
    return true;
  } catch (e) {
    console.error("[Firebase Admin] Initialization failed:", e instanceof Error ? e.message : e);
    isAdminAvailable = false;
    return false;
  }
}

export function getAdminAuth() {
  if (!isAdminAvailable) return null;
  return adminAuth;
}

export function getAdminDb() {
  if (!isAdminAvailable) return null;
  return adminDb;
}

export function getAdminStorage() {
  if (!isAdminAvailable) return null;
  return adminStorage;
}

export function isAdminReady(): boolean {
  return isAdminAvailable;
}

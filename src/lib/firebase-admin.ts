// ============================================================
// InterviewBanker — Firebase Admin SDK (Graceful Degradation)
// Uses dynamic import(). Falls back gracefully when not installed.
// Run: npm install firebase-admin
// ============================================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let adminApp: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let adminAuth: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let adminDb: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let adminStorage: any = null;
let isAdminAvailable = false;
let initAttempted = false;

export async function ensureAdmin(): Promise<boolean> {
  if (initAttempted) return isAdminAvailable;
  initAttempted = true;

  try {
    // Dynamic import — works even without the package installed
    const admin = await import("firebase-admin");

    // For Cloud Functions / production
    if (process.env.FIREBASE_CONFIG || process.env.K_SERVICE) {
      adminApp = admin.initializeApp();
    } else if (
      process.env.FIREBASE_ADMIN_PRIVATE_KEY &&
      process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
      process.env.FIREBASE_ADMIN_PROJECT_ID
    ) {
      const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY.replace(/\\n/g, "\n");
      adminApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey,
        }),
        projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
      });
    } else {
      console.warn("Firebase Admin: No credentials. Run: npm install firebase-admin");
      return false;
    }

    adminAuth = admin.auth();
    adminDb = admin.firestore();
    adminStorage = admin.storage();
    isAdminAvailable = true;
    console.log("Firebase Admin ready");
    return true;
  } catch {
    console.warn("Firebase Admin not available. Run: npm install firebase-admin");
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

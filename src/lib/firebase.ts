// ============================================================
// InterviewBanker — Firebase Client SDK (Graceful Degradation)
// Wraps Firebase in dynamic imports so the build works without it.
// Run: npm install firebase — then Firebase activates automatically.
// ============================================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let firebaseModules: any = null;
let firebaseLoadAttempted = false;
let firebaseLoadPromise: Promise<boolean> | null = null;

export async function ensureFirebase(): Promise<boolean> {
  // If already loaded successfully, return immediately
  if (firebaseModules !== null) return true;
  // If a load is in progress, wait for it
  if (firebaseLoadPromise) return firebaseLoadPromise;
  // If previous attempt failed, allow retry
  if (firebaseLoadAttempted) {
    firebaseLoadAttempted = false; // reset to allow retry
  }

  firebaseLoadAttempted = true;
  firebaseLoadPromise = (async () => {
    try {
      const [appMod, authMod, fsMod] = await Promise.all([
        import("firebase/app"),
        import("firebase/auth"),
        import("firebase/firestore"),
      ]);

      firebaseModules = {
        ...appMod,
        ...authMod,
        ...fsMod,
      };
      console.log("[Firebase] Client SDK loaded successfully");
      return true;
    } catch (e) {
      console.error("[Firebase] Failed to load SDK:", e);
      firebaseModules = null;
      firebaseLoadPromise = null;
      return false;
    }
  })();

  return firebaseLoadPromise;
}

export function isFirebaseAvailable(): boolean {
  return firebaseModules !== null;
}

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _app: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _auth: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _db: any = null;

export const firebase = {
  get app(): unknown {
    if (_app) return _app;
    if (!firebaseModules) return null;
    const apps = firebaseModules.getApps();
    _app = apps.length === 0 ? firebaseModules.initializeApp(firebaseConfig) : apps[0];
    return _app;
  },
  get auth(): unknown {
    if (_auth) return _auth;
    const app = this.app;
    if (!app || !firebaseModules) return null;
    _auth = firebaseModules.getAuth(app);
    return _auth;
  },
  get db(): unknown {
    if (_db) return _db;
    const app = this.app;
    if (!app || !firebaseModules) return null;
    // This project has NO "(default)" Firestore DB — it is named via
    // NEXT_PUBLIC_FIREBASE_DATABASE_ID. Using the default id returns
    // "5 NOT_FOUND" on every read/write.
    const dbId = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID;
    _db = dbId ? firebaseModules.getFirestore(app, dbId) : firebaseModules.getFirestore(app);
    return _db;
  },
  get modules() { return firebaseModules; },
  get isAvailable() { return firebaseModules !== null; },
};

"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { firebase, ensureFirebase } from "@/lib/firebase";

export interface AppUser {
  uid: string; email: string | null; displayName: string | null; photoURL: string | null;
  isGuest: boolean; isPremium: boolean; role: "user" | "admin"; createdAt: string;
  subscriptionTier?: "free" | "pro" | "flagship";
  emailVerified: boolean;
}

export interface SignUpProfile {
  username: string;
  country: string;
  acceptedTerms: boolean;
}

interface FirebaseAuthContextType {
  user: AppUser | null; loading: boolean; isFirebaseReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, name: string, profile?: SignUpProfile) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>; resetPassword: (email: string) => Promise<void>;
  sendVerificationEmail: () => Promise<{ sent: boolean }>;
  verifyEmail: (oobCode: string) => Promise<void>;
  reloadUser: () => Promise<boolean>;
  getIdToken: () => Promise<string | null>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType | undefined>(undefined);

function createGuestUser(): AppUser {
  return { uid: "guest_" + Math.random().toString(36).substring(2, 9), email: "guest@interviewbanker.com", displayName: "Guest User", photoURL: null, isGuest: true, isPremium: false, role: "user", createdAt: new Date().toISOString(), emailVerified: false };
}

function mapFirebaseUser(fbUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null; emailVerified?: boolean }): AppUser {
  return {
    uid: fbUser.uid,
    email: fbUser.email,
    displayName: fbUser.displayName || fbUser.email?.split("@")[0] || "User",
    photoURL: fbUser.photoURL,
    isGuest: false,
    isPremium: false,
    role: "user",
    createdAt: new Date().toISOString(),
    subscriptionTier: "free",
    emailVerified: fbUser.emailVerified ?? false,
  };
}

// ── Standalone verification helpers ──────────────────────────
// Extracted from the component so both signUpWithEmail (auto-send
// on signup) and sendVerificationEmail (manual Resend) can share
// the same logic without useCallback ordering issues.

async function getIdTokenInternal(): Promise<string | null> {
  try {
    const a = firebase.auth;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (!(a as any)?.currentUser) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return await (a as any).currentUser.getIdToken();
  } catch {
    return null;
  }
}

/**
 * Verification = Firebase's native email-verification LINK, and only that.
 * Shared by signup auto-send and the manual "Resend" button. The user clicks the
 * link in the email → Firebase sets emailVerified=true → the app (verify-code page
 * polling / gating) lets them in. No 6-digit code / SendGrid / Admin SDK — that
 * parallel system was the source of the Firestore/rate-limit/TLS fragility.
 */
export async function sendVerificationEmailInternal(): Promise<{ sent: boolean }> {
  try {
    const m = firebase.modules;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentUser = (firebase.auth as any)?.currentUser as any;
    if (!currentUser || typeof currentUser.getIdToken !== "function") {
      console.log("[Verify] No current user — cannot send verification link");
      return { sent: false };
    }
    // Firebase v12+ modular: sendEmailVerification(user, actionCodeSettings?)
    const sendFn = m?.sendEmailVerification || currentUser?.sendEmailVerification;
    if (typeof sendFn !== "function") {
      console.error("[Verify] sendEmailVerification unavailable");
      return { sent: false };
    }
    // Best-effort continue URL so the link returns the user to the app after Firebase
    // verifies it. Falls back to the default handler if the domain isn't an authorized
    // continue URI (avoids auth/unauthorized-continue-uri breaking the send).
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    try {
      const actionCodeSettings = origin ? { url: `${origin}/auth/verify`, handleCodeInApp: false } : undefined;
      await sendFn(currentUser, actionCodeSettings);
    } catch {
      await sendFn(currentUser); // retry without continue URL
    }
    console.log("[Verify] ✅ Verification link email sent");
    return { sent: true };
  } catch (e) {
    console.error("[Verify] Failed to send verification link:", e instanceof Error ? e.message : e);
    return { sent: false };
  }
}

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const hasConfig = typeof window !== "undefined" && !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_API_KEY !== "AIzaSyD-EXAMPLE-PLACEHOLDER";
  const isReady = firebase.isAvailable && hasConfig;

  // Safety net: if loading stays true for more than 5s, force guest.
  // This guarantees the UI is never stuck on "Loading..." — the original
  // bug was "block forever on onAuthStateChanged with no timeout", and
  // while the guest-user fix above makes that impossible (loading is set
  // false synchronously), a safety net costs nothing.
  useEffect(() => {
    if (!loading) return;
    const safety = setTimeout(() => {
      console.warn("[AUTHFIX v3] SAFETY TIMEOUT — loading was still true after 5s, forcing guest");
      setUser(createGuestUser());
      setLoading(false);
    }, 5000);
    return () => clearTimeout(safety);
  }, [loading]);

  useEffect(() => { let cancelled = false;
    try {
      // Start with a guest user immediately so pages never show a blank loading
      // screen. When Firebase initializes, we swap to the real user if signed in.
      // This eliminates the "infinite loading" problem entirely.
      console.log("[AUTHFIX v3]", Date.now(), "hasConfig:", hasConfig, "loading->false, guest created");
      const guest = createGuestUser();
      console.log("[AUTHFIX v3] guest uid:", guest.uid);
      setUser(guest);
      setLoading(false);
      console.log("[AUTHFIX v3] setLoading(false) called");

      if (!hasConfig) {
        console.log("[AUTHFIX v3] no Firebase config — staying guest-only");
        return;
      }

      (async () => {
        try {
          console.log("[AUTHFIX v3] ensureFirebase starting...");
          const ok = await ensureFirebase();
          console.log("[AUTHFIX v3] ensureFirebase result:", ok, "cancelled:", cancelled);
          if (!ok || cancelled) return;
          const m = firebase.modules; const a = firebase.auth;
          if (!m || !a || !m.onAuthStateChanged) {
            console.log("[AUTHFIX v3] Firebase modules/auth/onAuthStateChanged missing — staying guest");
            return;
          }
          console.log("[AUTHFIX v3] registering onAuthStateChanged...");
          m.onAuthStateChanged(a, (fbUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null; emailVerified?: boolean } | null) => {
            if (cancelled) return;
            console.log("[AUTHFIX v3] onAuthStateChanged fired, user:", fbUser?.uid || "null");
            if (fbUser) {
              setUser(mapFirebaseUser(fbUser));
            }
            // If no Firebase user, keep the guest user we already set
          });
        } catch (e) {
          console.error("[AUTHFIX v3] Async init error:", e);
        }
      })();
    } catch (e) {
      console.error("[AUTHFIX v3] Effect sync error:", e);
      // Force guest on any error to NEVER leave the UI stuck
      setUser(createGuestUser());
      setLoading(false);
    }
    return () => { cancelled = true; };
  }, [hasConfig]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.signInWithEmailAndPassword) throw new Error("Firebase not available");
    await m.signInWithEmailAndPassword(a, email, password);
  }, []);

  const signUpWithEmail = useCallback(async (email: string, password: string, name: string, profile?: SignUpProfile) => {
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.createUserWithEmailAndPassword) throw new Error("Firebase not available");
    const credential = await m.createUserWithEmailAndPassword(a, email, password);
    const fbUser = credential?.user;
    const uid = fbUser?.uid;

    // Update display name in Firebase Auth
    if (fbUser && m.updateProfile) {
      try { await m.updateProfile(fbUser, { displayName: name }); } catch { /* non-critical */ }
    }

    // Save username + country + terms to Firestore
    if (uid && profile) {
      try {
        const db = firebase.db;
        if (db && m.doc && m.setDoc) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const userRef = (m.doc as any)(db, "users", uid);
          const firestoreData: Record<string, unknown> = {
            email,
            displayName: name,
            username: profile.username,
            username_lower: profile.username.toLowerCase(),
            country: profile.country,
            acceptedTerms: profile.acceptedTerms,
            acceptedTermsAt: new Date().toISOString(),
            isGuest: false,
            isPremium: false,
            role: "user",
            subscriptionTier: "free",
            emailVerified: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (m.setDoc as any)(userRef, firestoreData, { merge: true });
        }
      } catch (e) {
        console.warn("[Auth] Failed to save profile to Firestore:", e);
      }
    }

    // Fire-and-forget welcome email — don't block signup
    try { const mod = await import("./emailService"); mod.sendWelcomeEmail(email, name || email.split("@")[0]); } catch {}

    // 🔑 Auto-send the verification email via the EXACT SAME function the Resend
    // button uses (sendVerificationEmailInternal). This is done HERE — inside
    // signUpWithEmail, awaited, immediately after account creation — rather than in
    // the page handler, because the page handler's call was being skipped by the
    // post-signup navigation/unmount race (onAuthStateChanged -> redirect to /app
    // fired before the handler reached the send). currentUser is guaranteed set here.
    try {
      console.log("[Auth] 🔑 signUpWithEmail: auto-sending verification via sendVerificationEmailInternal()");
      const result = await sendVerificationEmailInternal();
      console.log("[Auth] 🔑 Auto-verification result:", JSON.stringify(result));
    } catch (e) {
      console.warn("[Auth] Auto-send verification failed (non-critical):", e instanceof Error ? e.message : e);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.signInWithPopup || !m?.GoogleAuthProvider) throw new Error("Firebase not available");
    const provider = new m.GoogleAuthProvider();
    await m.signInWithPopup(a, provider);
  }, []);

  const logout = useCallback(async () => {
    // Clear localStorage user state
    localStorage.removeItem("gank_user");
    localStorage.removeItem("ib_user_settings");
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.signOut) { setUser(createGuestUser()); return; }
    await m.signOut(a);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.sendPasswordResetEmail) throw new Error("Firebase not available");
    await m.sendPasswordResetEmail(a, email);
  }, []);

  const sendVerificationEmail = useCallback(async (): Promise<{ sent: boolean }> => {
    return sendVerificationEmailInternal();
  }, []);

  const verifyEmail = useCallback(async (oobCode: string) => {
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.applyActionCode) throw new Error("Firebase not available");
    await m.applyActionCode(a, oobCode);
    // Refresh user state to pick up emailVerified = true
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentUser = (a as any).currentUser;
    if (currentUser) {
      await currentUser.reload();
      if (currentUser) {
        setUser(mapFirebaseUser(currentUser));
      }
    }
  }, []);

  // Force-reload the Firebase user and push the fresh state into context. Needed because
  // currentUser.reload() alone does NOT trigger onAuthStateChanged for an emailVerified-only
  // change — without this, the app's user.emailVerified stays stale after the user clicks
  // the verification link (breaking both the verify-code redirect and /app gating).
  const reloadUser = useCallback(async (): Promise<boolean> => {
    const a = firebase.auth;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentUser = (a as any)?.currentUser;
    if (!currentUser?.reload) return false;
    try {
      await currentUser.reload();
      setUser(mapFirebaseUser(currentUser));
      return !!currentUser.emailVerified;
    } catch { return false; }
  }, []);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    return getIdTokenInternal();
  }, []);

  return <FirebaseAuthContext.Provider value={{ user, loading, isFirebaseReady: isReady, signInWithEmail, signUpWithEmail, signInWithGoogle, logout, resetPassword, sendVerificationEmail, verifyEmail, reloadUser, getIdToken }}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) throw new Error("useFirebaseAuth must be used within FirebaseAuthProvider");
  return ctx;
}

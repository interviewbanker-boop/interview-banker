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
  sendVerificationEmail: () => Promise<{ sent: boolean; code?: string }>;
  verifyEmail: (oobCode: string) => Promise<void>;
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

async function trySendGridCode(): Promise<{ code?: string } | null> {
  try {
    const idToken = await getIdTokenInternal();
    if (!idToken) { console.log("[Verify] SendGrid: no ID token available"); return null; }
    const res = await fetch("/api/auth/send-verification", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    const data = await res.json();
    // Log the FULL response — detail has the actual SendGrid error body
    console.log("[Verify] SendGrid full response:", JSON.stringify(data));
    if (data.sent) {
      console.log("[Verify] ✅ SendGrid code email sent");
      return {}; // success, code was emailed
    }
    if (data.code) {
      console.log("[Verify] SendGrid unavailable — dev code:", data.code);
      return { code: data.code };
    }
    // Log error AND detail — detail has the actual SendGrid/Firebase error body
    if (data.error) {
      console.error("[Verify] Error:", data.error);
      if (data.step) console.error("[Verify] Failed at step:", data.step);
      if (data.detail) console.error("[Verify] Detail:", data.detail);
      if (data.status) console.error("[Verify] HTTP status:", data.status);
      if (data.firebaseError) console.error("[Verify] Firebase error object:", JSON.stringify(data.firebaseError));
      if (data.likelyRateLimit) console.error("[Verify] ⚠️  LIKELY RATE LIMIT — Google Identity Toolkit quota may be exhausted");
      if (data.hint) console.warn("[Verify] Hint:", data.hint);
    }
    if (data.reason) console.warn("[Verify] Reason:", data.reason);
  } catch (e) {
    console.error("[Verify] SendGrid exception:", e instanceof Error ? e.message : e);
  }
  return null;
}

/**
 * Shared verification flow — used both on auto-send (signup) and manual Resend.
 * Tries Firebase native email first, then Admin SDK + SendGrid 6-digit code.
 */
export async function sendVerificationEmailInternal(): Promise<{ sent: boolean; code?: string }> {
  console.log("[Verify] Starting verification...");
  let sent = false;
  let devCode: string | undefined;

  // PATH 1: Firebase native sendEmailVerification(currentUser) — no SendGrid needed
  try {
    const m = firebase.modules;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const currentUser = (firebase.auth as any)?.currentUser as any;
    if (currentUser && typeof currentUser.getIdToken === "function") {
      // Firebase v12+: sendEmailVerification(user) takes User as first arg
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sendFn = m?.sendEmailVerification || (currentUser as any)?.sendEmailVerification;
      if (typeof sendFn === "function") {
        await sendFn(currentUser);
        console.log("[Verify] ✅ Firebase native email sent");
        sent = true;
      }
    } else {
      console.log("[Verify] No currentUser or getUserToken not available");
    }
  } catch (e) {
    console.error("[Verify] Firebase native failed:", e instanceof Error ? e.message : e);
  }

  // PATH 2: Admin SDK + SendGrid with 6-digit code (always try, even if Path 1 succeeded)
  const sgResult = await trySendGridCode();
  if (sgResult) {
    if (sgResult.code) devCode = sgResult.code;
    sent = true;
  }

  if (!sent) console.error("[Verify] ❌ All paths failed — no email sent");
  return { sent, code: devCode };
}

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const hasConfig = typeof window !== "undefined" && !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_API_KEY !== "AIzaSyD-EXAMPLE-PLACEHOLDER";
  const isReady = firebase.isAvailable && hasConfig;

  useEffect(() => { let cancelled = false;
    (async () => {
      if (!hasConfig) { if (!cancelled) { setUser(createGuestUser()); setLoading(false); } return; }
      const ok = await ensureFirebase();
      if (!ok || cancelled) { if (!cancelled) { setUser(createGuestUser()); setLoading(false); } return; }
      const m = firebase.modules; const a = firebase.auth;
      if (!m || !a || !m.onAuthStateChanged) { if (!cancelled) { setUser(createGuestUser()); setLoading(false); } return; }
      m.onAuthStateChanged(a, (fbUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null; emailVerified?: boolean } | null) => {
        if (cancelled) return;
        if (fbUser) { setUser(mapFirebaseUser(fbUser)); }
        else { setUser(createGuestUser()); }
        setLoading(false);
      });
    })();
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

    // Automatically send verification code after signup (same as "Resend" flow)
    try {
      console.log("[Auth] Signup complete — auto-sending verification code...");
      const result = await sendVerificationEmailInternal();
      console.log("[Auth] Auto-verification result:", JSON.stringify(result));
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

  const sendVerificationEmail = useCallback(async (): Promise<{ sent: boolean; code?: string }> => {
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

  const getIdToken = useCallback(async (): Promise<string | null> => {
    return getIdTokenInternal();
  }, []);

  return <FirebaseAuthContext.Provider value={{ user, loading, isFirebaseReady: isReady, signInWithEmail, signUpWithEmail, signInWithGoogle, logout, resetPassword, sendVerificationEmail, verifyEmail, getIdToken }}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) throw new Error("useFirebaseAuth must be used within FirebaseAuthProvider");
  return ctx;
}

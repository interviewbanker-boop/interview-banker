"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { firebase, ensureFirebase } from "@/lib/firebase";

export interface AppUser {
  uid: string; email: string | null; displayName: string | null; photoURL: string | null;
  isGuest: boolean; isPremium: boolean; role: "user" | "admin"; createdAt: string;
  subscriptionTier?: "free" | "pro" | "flagship";
}

interface FirebaseAuthContextType {
  user: AppUser | null; loading: boolean; isFirebaseReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>; resetPassword: (email: string) => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType | undefined>(undefined);

function createGuestUser(): AppUser {
  return { uid: "guest_" + Math.random().toString(36).substring(2, 9), email: "guest@interviewbanker.com", displayName: "Guest User", photoURL: null, isGuest: true, isPremium: false, role: "user", createdAt: new Date().toISOString() };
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
      m.onAuthStateChanged(a, (fbUser: {uid:string;email:string|null;displayName:string|null;photoURL:string|null}) => {
        if (cancelled) return;
        if (fbUser) { setUser({ uid: fbUser.uid, email: fbUser.email, displayName: fbUser.displayName || fbUser.email?.split("@")[0] || "User", photoURL: fbUser.photoURL, isGuest: false, isPremium: false, role: "user", createdAt: new Date().toISOString(), subscriptionTier: "free" }); }
        else { setUser(createGuestUser()); }
        setLoading(false);
      });
    })();
    return () => { cancelled = true; };
  }, [hasConfig]);

  const signInWithEmail = useCallback(async (email: string, password: string) => { const a = firebase.auth; const m = firebase.modules; if (!a||!m?.signInWithEmailAndPassword) return; await m.signInWithEmailAndPassword(a, email, password); }, []);
  const signUpWithEmail = useCallback(async (email: string, password: string, name: string) => {
    const a = firebase.auth; const m = firebase.modules;
    if (!a || !m?.createUserWithEmailAndPassword) return;
    await m.createUserWithEmailAndPassword(a, email, password);
    // Fire-and-forget welcome email — don't block signup
    try { const mod = await import("./emailService"); mod.sendWelcomeEmail(email, name || email.split("@")[0]); } catch {}
  }, []);
  const logout = useCallback(async () => { const a = firebase.auth; const m = firebase.modules; if (!a||!m?.signOut) return; await m.signOut(a); }, []);
  const resetPassword = useCallback(async (email: string) => { const a = firebase.auth; const m = firebase.modules; if (!a||!m?.sendPasswordResetEmail) return; await m.sendPasswordResetEmail(a, email); }, []);

  return <FirebaseAuthContext.Provider value={{ user, loading, isFirebaseReady: isReady, signInWithEmail, signUpWithEmail, logout, resetPassword }}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) throw new Error("useFirebaseAuth must be used within FirebaseAuthProvider");
  return ctx;
}

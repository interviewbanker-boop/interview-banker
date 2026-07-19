"use client";
/* eslint-disable react-hooks/set-state-in-effect -- deriving local user state from the
   live Firebase auth context (external system sync) is the intended use of this effect. */

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useFirebaseAuth } from "@/lib/firebase-auth";

export interface User {
  id: string; name: string; email: string; isGuest: boolean; isPremium: boolean;
}

interface AuthContextType {
  user: User | null; loading: boolean;
  login: (email: string) => void; logout: () => void; upgradeToPremium: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function createGuestUser(): User {
  return { id: "guest", name: "Guest User", email: "guest@interviewbanker.com", isGuest: true, isPremium: false };
}

/** Derive premium status from the active subscription snapshot (+ dev override in dev). */
function derivePremium(fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    if (process.env.NODE_ENV === "development") {
      const override = localStorage.getItem("ib_dev_plan_override");
      if (override === "pro" || override === "premium") return true;
      if (override === "free") return false;
    }
    const sub = localStorage.getItem("ib_subscription");
    if (sub) {
      const d = JSON.parse(sub);
      if (d.status === "active" || d.status === "trialing") return true;
      if (d.status === "canceled") return false;
    }
  } catch {}
  return fallback;
}

/**
 * AuthProvider — legacy auth surface, now backed by LIVE Firebase auth state
 * (it is mounted inside FirebaseAuthProvider). Previously it read a one-time
 * localStorage snapshot ("gank_user") that went stale after sign-in/sign-up via
 * client navigation, leaving a "Guest" badge on real accounts. Deriving from
 * useFirebaseAuth() keeps every useAuth() consumer in sync with the real user.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user: fbUser, loading: fbLoading } = useFirebaseAuth();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (fbLoading) return;
    if (!fbUser || fbUser.isGuest) {
      setUser(createGuestUser());
      return;
    }
    setUser({
      id: fbUser.uid,
      name: fbUser.displayName || fbUser.email?.split("@")[0] || "User",
      email: fbUser.email || "",
      isGuest: false,
      isPremium: derivePremium(fbUser.isPremium),
    });
  }, [fbUser, fbLoading]);

  // Kept for backwards-compat with existing callers. Firebase is the source of
  // truth, so these are best-effort local nudges (real auth happens via Firebase).
  const login = useCallback((email: string) => {
    setUser((prev) => ({ id: prev?.id || "user", name: email.split("@")[0], email, isGuest: false, isPremium: prev?.isPremium ?? false }));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("gank_user");
    setUser(createGuestUser());
  }, []);

  const upgradeToPremium = useCallback(() => {
    setUser((prev) => (prev ? { ...prev, isPremium: true } : prev));
  }, []);

  return <AuthContext.Provider value={{ user, loading: fbLoading, login, logout, upgradeToPremium }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

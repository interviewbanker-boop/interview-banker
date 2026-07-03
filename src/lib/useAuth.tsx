"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface User {
  id: string; name: string; email: string; isGuest: boolean; isPremium: boolean;
}

interface AuthContextType {
  user: User | null; loading: boolean;
  login: (email: string) => void; logout: () => void; upgradeToPremium: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function createGuestUser(): User {
  return { id: "guest_" + Math.random().toString(36).substring(2, 9), name: "Guest User", email: "guest@interviewbanker.com", isGuest: true, isPremium: false };
}

function createRealUser(email: string): User {
  return { id: "user_" + Date.now().toString(36), name: email.split("@")[0], email, isGuest: false, isPremium: false };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("gank_user");
      if (saved) { setUser(JSON.parse(saved)); } else {
        const guest = createGuestUser(); setUser(guest);
        localStorage.setItem("gank_user", JSON.stringify(guest));
      }
    } catch { const guest = createGuestUser(); setUser(guest); }
    setLoading(false);
  }, []);

  const login = useCallback((email: string) => {
    const realUser = createRealUser(email); setUser(realUser);
    localStorage.setItem("gank_user", JSON.stringify(realUser));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("gank_user");
    const guest = createGuestUser(); setUser(guest);
    localStorage.setItem("gank_user", JSON.stringify(guest));
  }, []);

  const upgradeToPremium = useCallback(() => {
    setUser((prev) => { if (!prev) return prev; const updated = { ...prev, isPremium: true }; localStorage.setItem("gank_user", JSON.stringify(updated)); return updated; });
  }, []);

  return <AuthContext.Provider value={{ user, loading, login, logout, upgradeToPremium }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

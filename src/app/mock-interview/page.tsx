"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";

export default function MockInterviewPage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user?.isGuest) {
      router.replace("/auth/login");
    } else if (user && !user.isGuest) {
      router.replace("/app/mock-interview");
    } else {
      router.replace("/auth/login");
    }
  }, [user, router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-muted-foreground">Redirecting...</p>
    </div>
  );
}

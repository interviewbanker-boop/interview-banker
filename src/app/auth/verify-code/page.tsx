"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { Loader2Icon, MailIcon, CheckCircleIcon } from "lucide-react";

function onboardingComplete(): boolean {
  try {
    const raw = localStorage.getItem("ib_onboarding");
    if (raw) return !!JSON.parse(raw).completedAt;
  } catch {}
  return false;
}

export default function VerifyCodePage() {
  const router = useRouter();
  const { user, sendVerificationEmail, reloadUser, loading } = useFirebaseAuth();
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const redirectedRef = useRef(false);

  const goAfterVerified = useCallback(() => {
    if (redirectedRef.current) return;
    redirectedRef.current = true;
    // Mandatory onboarding comes right after verification, then the app.
    router.replace(onboardingComplete() ? "/app" : "/auth/onboarding");
  }, [router]);

  // Not authenticated → back to login
  useEffect(() => {
    if (!loading && (!user || user.isGuest)) router.replace("/auth/login");
  }, [user, loading, router]);

  // Already verified (link clicked, or verified elsewhere) → move on
  useEffect(() => {
    if (!loading && user && !user.isGuest && user.emailVerified) goAfterVerified();
  }, [user, loading, goAfterVerified]);

  // Poll every 4s: after the user clicks the email link, reloadUser() re-reads the
  // Firebase user and pushes emailVerified=true into context, which triggers the
  // "already verified" redirect effect above (and unblocks /app gating).
  useEffect(() => {
    if (!user || user.isGuest || user.emailVerified) return;
    const interval = setInterval(async () => {
      const verified = await reloadUser();
      if (verified) goAfterVerified();
    }, 4000);
    return () => clearInterval(interval);
  }, [user, reloadUser, goAfterVerified]);

  const handleResend = async () => {
    setResending(true); setError("");
    const result = await sendVerificationEmail();
    if (result.sent) { setResent(true); setTimeout(() => setResent(false), 5000); }
    else setError("Couldn't send the email right now. Please wait a moment and try again.");
    setResending(false);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gradient-hero"><Loader2Icon className="animate-spin text-primary" size={24} /></div>;
  if (!user || user.isGuest) return null;
  if (user.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <div className="text-center max-w-sm">
          <CheckCircleIcon size={48} className="text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Email Verified!</h1>
          <p className="text-muted-foreground text-sm">Signing you in…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-hero px-4">
      <div className="w-full max-w-sm text-center">
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-6">
          <MailIcon size={32} className="text-blue-600" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Verify your email</h1>
        <p className="text-sm text-muted-foreground mb-2">
          We sent a verification link to <strong>{user?.email || "your email"}</strong>
        </p>
        <p className="text-xs text-muted-foreground mb-6">
          Click the link in that email to verify your account. This page will continue automatically once you do. Check your spam folder if you don&apos;t see it.
        </p>

        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-6">
          <Loader2Icon size={14} className="animate-spin" />
          <span>Waiting for verification…</span>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-sm text-red-700">{error}</div>
        )}
        {resent && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-4 text-sm text-green-700">
            Verification link sent again — check your inbox.
          </div>
        )}

        <button
          onClick={handleResend}
          disabled={resending}
          className="text-sm text-primary font-medium hover:underline disabled:opacity-50"
        >
          {resending ? "Sending…" : "Resend verification email"}
        </button>
      </div>
    </div>
  );
}

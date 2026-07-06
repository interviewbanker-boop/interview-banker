"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { Loader2Icon, MailIcon, CheckCircleIcon } from "lucide-react";

export default function VerifyCodePage() {
  const router = useRouter();
  const { user, sendVerificationEmail, loading } = useFirebaseAuth();
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);

  // Auto-redirect if not authenticated (render-phase guard replaced with effect)
  useEffect(() => {
    if (!loading && (!user || user.isGuest)) {
      router.replace("/auth/login");
    }
  }, [user, loading, router]);

  // Auto-redirect if already verified
  useEffect(() => {
    if (!loading && user && !user.isGuest && user.emailVerified) {
      router.replace("/app");
    }
  }, [user, loading, router]);

  // Poll for verification every 5 seconds
  useEffect(() => {
    if (!user || user.isGuest || user.emailVerified) return;
    const interval = setInterval(async () => {
      try {
        const { firebase } = await import("@/lib/firebase");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const currentUser = (firebase.auth as any)?.currentUser;
        if (currentUser?.reload) {
          await currentUser.reload();
          // After reload, onAuthStateChanged will fire if emailVerified changed
        }
      } catch {}
    }, 5000);
    return () => clearInterval(interval);
  }, [user]);

  const handleResend = async () => {
    setResending(true);
    const result = await sendVerificationEmail();
    if (result.sent) setResent(true);
    setResending(false);
    setTimeout(() => setResent(false), 5000);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gradient-hero"><Loader2Icon className="animate-spin text-primary" size={24} /></div>;
  // Redirect handled by useEffect above — just don't render while redirecting
  if (!user || user.isGuest) return null;
  if (user.emailVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <div className="text-center max-w-sm">
          <CheckCircleIcon size={48} className="text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Email Verified!</h1>
          <p className="text-muted-foreground text-sm">Redirecting to the app...</p>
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
        <h1 className="text-2xl font-bold text-foreground mb-2">Check your email</h1>
        <p className="text-sm text-muted-foreground mb-2">
          We sent a verification link to <strong>{user?.email || "your email"}</strong>
        </p>
        <p className="text-xs text-muted-foreground mb-6">
          Click the link in the email to verify your account. Check your spam folder if you don&apos;t see it.
        </p>

        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-6">
          <Loader2Icon size={14} className="animate-spin" />
          <span>Waiting for verification...</span>
        </div>

        {resent && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-4 text-sm text-green-700">
            Verification email sent again!
          </div>
        )}

        <button
          onClick={handleResend}
          disabled={resending}
          className="text-sm text-primary font-medium hover:underline disabled:opacity-50"
        >
          {resending ? "Sending..." : "Resend verification email"}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { CheckIcon, XIcon, Loader2Icon } from "lucide-react";

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyEmail, sendVerificationEmail, user } = useFirebaseAuth();

  const [status, setStatus] = useState<"verifying" | "success" | "error" | "resent">("verifying");
  const [errorMsg, setErrorMsg] = useState("");
  const [resending, setResending] = useState(false);

  const oobCode = searchParams.get("oobCode");

  useEffect(() => {
    // Wait for auth state to resolve before deciding what to do
    if (!user) return; // auth still loading — wait for re-run

    if (!oobCode) {
      // No oobCode — either the user is already verified, or Firebase's action handler
      // verified the link and redirected here (continue URL). Either way, hand off to the
      // verify-code waiting screen, which polls for emailVerified and routes into the app.
      if (!user.isGuest && user.emailVerified) {
        /* eslint-disable-next-line react-hooks/set-state-in-effect */
        setStatus("success");
        setTimeout(() => router.replace("/auth/verify-code"), 800);
      } else {
        router.replace("/auth/verify-code");
      }
      return;
    }

    // Has oobCode — only run verification once
    if (status === "verifying" && oobCode) {
      (async () => {
        try {
          await verifyEmail(oobCode);
          setStatus("success");
          // If user is signed in (same device), check onboarding then redirect.
          // If not (different device), redirect to login with verified flag.
          if (!user.isGuest && user.emailVerified) {
            const onboardingDone = (() => {
              try {
                const raw = localStorage.getItem("ib_onboarding");
                if (raw) return !!JSON.parse(raw).completedAt;
              } catch {}
              return false;
            })();
            setTimeout(() => router.push(onboardingDone ? "/app" : "/auth/onboarding"), 2000);
          } else {
            setTimeout(() => router.push("/auth/login?verified=1"), 2000);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          if (msg.includes("expired")) {
            setErrorMsg("This verification link has expired. Please request a new one.");
          } else if (msg.includes("invalid")) {
            setErrorMsg("This verification link is invalid or has already been used.");
          } else {
            setErrorMsg(msg || "Verification failed. Please try again.");
          }
          setStatus("error");
        }
      })();
    }
  }, [oobCode, user, status, verifyEmail, router]);

  const handleResend = async () => {
    setResending(true);
    const result = await sendVerificationEmail();
    const sent = result.sent;
    if (sent) {
      setStatus("resent");
    } else {
      setErrorMsg("Failed to send verification email. Please try again later.");
    }
    setResending(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-hero px-4">
      <div className="w-full max-w-sm text-center">
        {/* Status icons */}
        {status === "verifying" && (
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <Loader2Icon size={32} className="text-primary animate-spin" />
          </div>
        )}
        {status === "success" && (
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
            <CheckIcon size={32} className="text-green-600" />
          </div>
        )}
        {(status === "error") && (
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-6">
            <XIcon size={32} className="text-red-500" />
          </div>
        )}
        {status === "resent" && (
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-6">
            <CheckIcon size={32} className="text-blue-600" />
          </div>
        )}

        <h1 className="text-2xl font-bold text-foreground mb-2">
          {status === "verifying" && "Verifying your email..."}
          {status === "success" && "Email Verified!"}
          {status === "error" && "Verification Failed"}
          {status === "resent" && "Email Sent!"}
        </h1>

        <p className="text-sm text-muted-foreground mb-6">
          {status === "verifying" && "Please wait while we verify your email address."}
          {status === "success" && "Your email has been verified. Redirecting to the app..."}
          {status === "error" && errorMsg}
          {status === "resent" && "Check your inbox for a new verification link."}
        </p>

        {status === "error" && (
          <div className="space-y-3">
            <button
              onClick={handleResend}
              disabled={resending}
              className="bg-gradient-brand text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {resending ? "Sending..." : "Resend Verification Email"}
            </button>
            <br />
            <a href="/app" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Go to app
            </a>
          </div>
        )}

        {status === "resent" && (
          <a href="/app" className="text-sm text-primary font-medium hover:underline">
            Go to app
          </a>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <Loader2Icon size={24} className="text-primary animate-spin" />
      </div>
    }>
      <VerifyContent />
    </Suspense>
  );
}

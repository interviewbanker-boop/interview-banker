"use client";

import { useState, useCallback, useEffect } from "react";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { MailIcon, XIcon, Loader2Icon } from "lucide-react";

export default function VerificationBanner() {
  const { user, sendVerificationEmail } = useFirebaseAuth();
  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Periodically refresh user to detect when email gets verified
  useEffect(() => {
    if (!user || user.isGuest || user.emailVerified) return;
    const interval = setInterval(async () => {
      try {
        const { firebase, ensureFirebase } = await import("@/lib/firebase");
        await ensureFirebase();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const currentUser = (firebase.auth as any)?.currentUser;
        if (currentUser?.reload) {
          await currentUser.reload();
          // After reload, the onAuthStateChanged listener should fire with updated state
        }
      } catch { /* silently retry */ }
    }, 15000); // poll every 15 seconds
    return () => clearInterval(interval);
  }, [user]);

  const handleResend = useCallback(async () => {
    setSending(true);
    const result = await sendVerificationEmail();
    if (result.sent) setSent(true);
    setSending(false);
    if (result.sent) setTimeout(() => setSent(false), 5000);
  }, [sendVerificationEmail]);

  // Don't show if guest, already verified, or dismissed
  if (!user || user.isGuest || user.emailVerified || dismissed) return null;

  return (
    <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-2 min-w-0">
        <MailIcon size={15} className="text-amber-600 shrink-0" />
        <span className="text-sm text-amber-800 truncate">
          <strong>Verify your email</strong> — check {user.email || "your inbox"} for a verification link.
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleResend}
          disabled={sending || sent}
          className="text-xs bg-amber-200 hover:bg-amber-300 text-amber-900 px-3 py-1 rounded-full font-medium transition-colors disabled:opacity-50 flex items-center gap-1"
        >
          {sending && <Loader2Icon size={10} className="animate-spin" />}
          {sent ? "Sent!" : "Resend"}
        </button>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-500 hover:text-amber-700 transition-colors"
          aria-label="Dismiss"
        >
          <XIcon size={14} />
        </button>
      </div>
    </div>
  );
}

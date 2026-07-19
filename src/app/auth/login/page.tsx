"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { cn, passwordStrength, COUNTRIES } from "@/lib/utils";
import { ArrowRightIcon, EyeIcon, EyeOffIcon, CheckIcon, XIcon, Loader2Icon } from "lucide-react";

// ── reCAPTCHA v3 helpers ──────────────────────────────────
declare global {
  interface Window { grecaptcha: { ready: (cb: () => void) => void; execute: (key: string, opts: { action: string }) => Promise<string>; } | undefined; onRecaptchaLoad: (() => void) | undefined; }
}

let recaptchaLoadFailed = false; // Module-level — persists across re-renders

function loadRecaptchaScript(siteKey: string): Promise<boolean> {
  return new Promise((resolve) => {
    // Already loaded — return immediately
    if (window.grecaptcha?.ready) { resolve(true); return; }
    // Already failed in this session — don't retry
    if (recaptchaLoadFailed) { resolve(false); return; }
    // Timeout after 8 seconds — don't block the form forever
    const timeout = setTimeout(() => {
      console.warn("[reCAPTCHA] Script load timed out (network appears to block Google)");
      recaptchaLoadFailed = true;
      resolve(false);
    }, 8000);
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true; script.defer = true;
    // Use the script's own onload + grecaptcha.ready() to detect readiness.
    // BUGFIX: the previous code waited for a `window.onRecaptchaLoad` callback that
    // is NEVER invoked for `api.js?render=<key>` (that callback only fires when the
    // URL includes `&onload=...`). As a result the promise ALWAYS hit the 8s timeout
    // and falsely reported "failed to load" even when the script loaded perfectly.
    script.onload = () => {
      clearTimeout(timeout);
      const g = window.grecaptcha;
      if (g?.ready) g.ready(() => resolve(true));
      else resolve(!!g);
    };
    script.onerror = () => {
      clearTimeout(timeout);
      // Observed cause on some networks: net::ERR_BLOCKED_BY_ORB — a TLS-inspecting
      // proxy / security appliance blocks the cross-origin script sub-resource even
      // though google.com itself is reachable. This is environmental, not an
      // ad-blocker/extension, and not fixable in app code — so we fail OPEN and let
      // the server-side protections (rate limiting + bot scoring) carry the load.
      console.warn("[reCAPTCHA] Script blocked/unreachable (e.g. ERR_BLOCKED_BY_ORB / network proxy) — falling back to server-side protection");
      recaptchaLoadFailed = true;
      resolve(false);
    };
    document.head.appendChild(script);
  });
}

async function getRecaptchaToken(siteKey: string): Promise<string | null> {
  if (!siteKey) return null;
  try {
    const loaded = await loadRecaptchaScript(siteKey);
    if (!loaded || !window.grecaptcha?.execute) return null;
    const token = await window.grecaptcha.execute(siteKey, { action: "signup" });
    return token || null;
  } catch (e) {
    console.warn("[reCAPTCHA] Token generation failed:", e);
    return null;
  }
}

// ── Inner component (uses useSearchParams) ────────────────
function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, signInWithEmail, signUpWithEmail, signInWithGoogle, resetPassword } = useFirebaseAuth();

  console.log("[LOGIN-PAGE v3] render — authLoading:", authLoading, "user:", user?.uid, "isGuest:", user?.isGuest);

  const defaultMode = (searchParams.get("mode") === "signup" ? "signup" : "signin") as "signin" | "signup";
  const verifiedParam = searchParams.get("verified");
  const [mode, setMode] = useState<"signin" | "signup">(defaultMode);

  // Redirect if already signed in with real account
  useEffect(() => {
    console.log("[LOGIN-REDIRECT v3] checking — authLoading:", authLoading, "user:", user?.uid, "isGuest:", user?.isGuest);
    if (!authLoading && user && !user.isGuest) {
      console.log("[LOGIN-REDIRECT v3] redirecting to /app");
      router.push("/app");
    }
  }, [user, authLoading, router]);

  // ── Form state ──────────────────────────────────────────
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [surname, setSurname] = useState("");
  const [username, setUsername] = useState("");
  const [country, setCountry] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [captchaBlocked, setCaptchaBlocked] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recovering, setRecovering] = useState(false);

  // ── Username availability ───────────────────────────────
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "available" | "taken" | "checking">("idle");
  const usernameTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const checkUsername = useCallback(async (val: string) => {
    if (val.trim().length < 2) { setUsernameStatus("idle"); return; }
    setUsernameStatus("checking");
    try {
      const res = await fetch("/api/auth/check-username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: val.trim() }),
      });
      const data = await res.json();
      setUsernameStatus(data.available ? "available" : "taken");
    } catch {
      setUsernameStatus("idle"); // Graceful — allow on error
    }
  }, []);

  const handleUsernameChange = (val: string) => {
    setUsername(val);
    setUsernameStatus("idle");
    if (usernameTimer.current) clearTimeout(usernameTimer.current);
    if (val.trim().length >= 2) {
      usernameTimer.current = setTimeout(() => checkUsername(val), 500);
    }
  };

  // ── Validation ──────────────────────────────────────────
  function validateSignUp(): boolean {
    const errs: Record<string, string> = {};
    if (!email.includes("@")) errs.email = "Please enter a valid email";
    if (password.length < 8) errs.password = "Password must be at least 8 characters";
    else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) errs.password = "Password must contain letters and numbers";
    if (password !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    if (username.trim().length < 2) errs.username = "Username must be at least 2 characters";
    else if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) errs.username = "Only letters, numbers, and underscores";
    if (!country) errs.country = "Please select your country";
    if (!agreedToTerms) errs.terms = "You must agree to the Terms and Privacy Policy";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validateSignIn(): boolean {
    const errs: Record<string, string> = {};
    if (!email.includes("@")) errs.email = "Please enter a valid email";
    if (!password) errs.password = "Password is required";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  // ── Password strength ───────────────────────────────────
  const pwStrength = password.length > 0 ? passwordStrength(password) : null;

  // ── Handlers ────────────────────────────────────────────
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignIn()) return;
    setError(""); setSuccess(""); setSubmitting(true);

    // CAPTCHA verification — must pass before any credential check
    const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
    const captchaToken = await getRecaptchaToken(siteKey);
    if (captchaToken) {
      try {
        const verifyRes = await fetch("/api/auth/verify-recaptcha", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: captchaToken }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyData.success) {
          setError("Security verification failed. Please try again.");
          setSubmitting(false);
          return;
        }
      } catch {
        setError("Security check failed. Please try again.");
        setSubmitting(false);
        return;
      }
    } else if (siteKey && recaptchaLoadFailed) {
      // reCAPTCHA couldn't load — warn but proceed with server-side protections
      console.warn("[reCAPTCHA] Skipped for sign-in — server-side rate limiting + bot detection still active");
      setCaptchaBlocked(true);
      // Don't block — fall through to auth. Server-side middleware still enforces
      // rate limiting (5/min), bot scoring, and rapid-fire detection.
    }
    // If siteKey is empty (not configured), silently skip — dev fallback

    // Clear any stale cached Firebase Auth session before attempting sign-in.
    // This prevents auth/invalid-credential errors when an account was deleted
    // (manually or via the app) and the browser still holds old persistence state.
    try {
      const { firebase } = await import("@/lib/firebase");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fbAuth = (firebase as any).auth;
      if (fbAuth?.signOut) await fbAuth.signOut();
    } catch {}

    try {
      await signInWithEmail(email, password);
      localStorage.setItem("gank_user", JSON.stringify({
        id: "user_" + new Date().getTime().toString(36), name: email.split("@")[0], email, isGuest: false, isPremium: false
      }));
      setSuccess("Signed in! Redirecting...");
      setTimeout(() => router.push("/app"), 800);
    } catch (err) {
      console.error("[SignIn]", err);
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("user-disabled")) {
        // Account was deactivated — offer recovery
        setError("This account has been deactivated.");
        setShowRecovery(true);
      } else if (msg.includes("invalid-credential")) {
        // Stale cached session likely cleared above — suggest retry
        setError("Your session was refreshed. Please try signing in again.");
      } else if (msg.includes("wrong-password")) {
        setError("Invalid email or password. Please check your credentials and try again.");
      } else if (msg.includes("too-many-requests")) {
        setError("Too many attempts. Please wait a moment and try again.");
      } else if (msg.includes("user-not-found")) {
        // Don't leak whether the email exists — use the same message as invalid password
        setError("Invalid email or password. Please check your credentials and try again.");
      } else if (msg.includes("Firebase not available")) {
        setError("Authentication service is temporarily unavailable. Please refresh the page and try again.");
      } else {
        setError("Sign in failed. Please refresh and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignUp()) return;
    if (usernameStatus === "taken") { setError("That username is already taken. Please choose another."); return; }
    setError(""); setSuccess(""); setSubmitting(true);

    // CAPTCHA verification
    const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "";
    const captchaToken = await getRecaptchaToken(siteKey);
    if (captchaToken) {
      try {
        const verifyRes = await fetch("/api/auth/verify-recaptcha", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: captchaToken }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyData.success) {
          setError("Security verification failed. Please try again.");
          setSubmitting(false);
          return;
        }
      } catch {
        setError("Security check failed. Please try again.");
        setSubmitting(false);
        return;
      }
    } else if (siteKey && recaptchaLoadFailed) {
      // reCAPTCHA couldn't load — warn but proceed with server-side protections
      console.warn("[reCAPTCHA] Skipped for sign-up — server-side rate limiting + bot detection still active");
      setCaptchaBlocked(true);
      // Don't block — fall through to auth
    }
    // If siteKey is empty (not configured), silently skip — dev fallback

    // Clear stale cached Firebase Auth session before sign-up (same reason as sign-in)
    try {
      const { firebase } = await import("@/lib/firebase");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fbAuth = (firebase as any).auth;
      if (fbAuth?.signOut) await fbAuth.signOut();
    } catch {}

    try {
      await signUpWithEmail(email, password, username.trim(), {
        username: username.trim(),
        country,
        acceptedTerms: agreedToTerms,
      });
      localStorage.setItem("gank_user", JSON.stringify({
        id: "user_" + new Date().getTime().toString(36), name: `${firstName} ${surname}`.trim() || username.trim() || email.split("@")[0], email, isGuest: false, isPremium: false
      }));
      try {
        const existing = JSON.parse(localStorage.getItem("ib_user_settings") || "{}");
        localStorage.setItem("ib_user_settings", JSON.stringify({
          ...existing, firstName: firstName.trim(), surname: surname.trim(), username: username.trim(), country, email,
        }));
      } catch { /* best effort */ }

      // Verification email is auto-sent inside signUpWithEmail() (awaited above) via the
      // exact same sendVerificationEmailInternal() the Resend button uses — kept there so
      // the post-signup navigation race can't skip it. Do NOT duplicate the call here.

      setSuccess("Account created! Check your email to verify...");
      setTimeout(() => router.push("/auth/verify-code"), 1000);
    } catch (err) {
      console.error("[SignUp]", err);
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("email-already-in-use")) {
        setError(""); // Clear to avoid duplicate messages
        setError("An account with this email already exists.");
        // Don't switch automatically — show a button instead
      } else if (msg.includes("Firebase not available")) {
        setError("Authentication service is temporarily unavailable. Please refresh the page and try again.");
      } else {
        setError(msg || "Account creation failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecover = async () => {
    setRecovering(true); setError("");
    try {
      const res = await fetch("/api/users/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.removeItem("ib_account_deletion");
        setSuccess("Account recovered! You can now sign in.");
        setShowRecovery(false);
      } else if (data.gracePeriodExpired) {
        setError("The 30-day recovery period has expired. This account cannot be recovered.");
        setShowRecovery(false);
      } else {
        setError(data.error || "Recovery failed. Please try again.");
      }
    } catch {
      setError("Recovery request failed. Please try again.");
    } finally {
      setRecovering(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(""); setSubmitting(true);
    try {
      await signInWithGoogle();
      localStorage.setItem("gank_user", JSON.stringify({
        id: "google_" + new Date().getTime().toString(36), name: email || "User", email: email || "user@gmail.com", isGuest: false, isPremium: false
      }));
    } catch (err) {
      console.error("[GoogleSignIn]", err);
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("popup-closed-by-user")) {
        setError("Sign-in popup was closed. Please try again.");
      } else if (msg.includes("Firebase not available")) {
        setError("Authentication service unavailable. Please refresh and try again.");
      } else {
        setError("Google sign-in failed. Please try again or use email sign-in.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.includes("@")) { setError("Enter your email address first"); return; }
    setError(""); setSubmitting(true);
    try {
      await resetPassword(email);
      setSuccess("Password reset link sent! Check your inbox.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset email");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Loading state ───────────────────────────────────────
  if (authLoading) {
    console.log("[LOGIN-PAGE v3] rendering 'Loading...' because authLoading is true");
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <div className="text-muted-foreground text-sm">Loading... (v3)</div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col bg-gradient-hero">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 mb-6">
              <img src="/logo-icon.png" alt="InterviewBanker" className="w-10 h-10 rounded-lg" />
              <span className="font-semibold text-lg">InterviewBanker</span>
            </Link>
          </div>

          {/* Verified from email link banner */}
          {verifiedParam === "1" && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-sm">
              <p className="font-semibold text-green-800 mb-1">Email verified!</p>
              <p className="text-green-700">Your email has been confirmed. Sign in to continue to the app.</p>
            </div>
          )}

          {/* Guest banner */}
          {user?.isGuest && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-6 text-sm text-blue-800">
              You are browsing as a <strong>guest</strong>. Create an account to save your progress.
            </div>
          )}

          {/* Mode tabs */}
          <div className="flex bg-muted rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => { setMode("signin"); setError(""); setSuccess(""); setFieldErrors({}); }}
              className={cn(
                "flex-1 py-2.5 rounded-lg text-sm font-medium transition-all",
                mode === "signin" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode("signup"); setError(""); setSuccess(""); setFieldErrors({}); }}
              className={cn(
                "flex-1 py-2.5 rounded-lg text-sm font-medium transition-all",
                mode === "signup" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Create Account
            </button>
          </div>

          <h1 className="text-2xl font-bold text-foreground mb-1 text-center">
            {mode === "signin" ? "Welcome Back" : "Create Your Account"}
          </h1>
          <p className="text-sm text-muted-foreground mb-6 text-center">
            {mode === "signin"
              ? "Sign in to continue your interview preparation"
              : "Start your journey to ace those interviews"}
          </p>

          {/* Success/Error messages */}
          {captchaBlocked && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 text-sm">
              <p className="font-semibold text-amber-800 mb-1">Continuing without the optional security check</p>
              <p className="text-amber-700 mb-2">
                An extra bot-protection check (Google reCAPTCHA) didn&apos;t load, so we&apos;re skipping it. Your account is still protected by server-side verification, and <strong>you can continue normally</strong> — no action needed.
              </p>
            </div>
          )}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 text-sm text-red-700">
              {error}
              {showRecovery && (
                <button
                  type="button"
                  onClick={handleRecover}
                  disabled={recovering}
                  className="block mt-2 bg-green-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  {recovering ? "Recovering..." : "Recover My Account"}
                </button>
              )}
              {error.includes("already exists") && (
                <button
                  type="button"
                  onClick={() => { setMode("signin"); setError(""); setFieldErrors({}); }}
                  className="block mt-2 text-primary font-medium hover:underline text-xs"
                >
                  Switch to Sign In with this email →
                </button>
              )}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-4 text-sm text-green-700">{success}</div>
          )}

          {/* reCAPTCHA notice — required by Google ToS for invisible reCAPTCHA v3 */}
          <p className="text-[10px] text-muted-foreground text-center mt-2 mb-4">
            This site is protected by reCAPTCHA and the Google{" "}
            <a href="https://policies.google.com/privacy" className="underline" target="_blank" rel="noopener">Privacy Policy</a>{" "}
            and{" "}
            <a href="https://policies.google.com/terms" className="underline" target="_blank" rel="noopener">Terms of Service</a> apply.
          </p>

          {/* ── Sign In Form ─────────────────────────────── */}
          {mode === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">Email</label>
                <input
                  type="email" value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(""); setFieldErrors(f => ({ ...f, email: "" })); }}
                  placeholder="you@example.com"
                  className={cn(
                    "w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors",
                    fieldErrors.email ? "border-red-300 ring-1 ring-red-200" : "border-border"
                  )}
                  disabled={submitting}
                  autoComplete="email"
                />
                {fieldErrors.email && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.email}</p>}
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-foreground">Password</label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={submitting}
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(""); setFieldErrors(f => ({ ...f, password: "" })); }}
                    placeholder="Enter your password"
                    className={cn(
                      "w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors pr-10",
                      fieldErrors.password ? "border-red-300 ring-1 ring-red-200" : "border-border"
                    )}
                    disabled={submitting}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                  </button>
                </div>
                {fieldErrors.password && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.password}</p>}
              </div>
              <button
                type="submit"
                disabled={submitting || !email || !password}
                className="w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? "Signing in..." : <>Sign In <ArrowRightIcon size={16} /></>}
              </button>
            </form>
          )}

          {/* ── Sign Up Form ─────────────────────────────── */}
          {mode === "signup" && (
            <form onSubmit={handleSignUp} className="space-y-4">
              {/* Email */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">Email</label>
                <input
                  type="email" value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(""); setFieldErrors(f => ({ ...f, email: "" })); }}
                  placeholder="you@example.com"
                  className={cn(
                    "w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors",
                    fieldErrors.email ? "border-red-300 ring-1 ring-red-200" : "border-border"
                  )}
                  disabled={submitting}
                  autoComplete="email"
                />
                {fieldErrors.email && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.email}</p>}
              </div>

              {/* Name — First & Surname */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1.5">First Name</label>
                  <input
                    type="text" value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First"
                    className="w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors border-border"
                    disabled={submitting}
                    autoComplete="given-name"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground block mb-1.5">Surname</label>
                  <input
                    type="text" value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    placeholder="Surname"
                    className="w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors border-border"
                    disabled={submitting}
                    autoComplete="family-name"
                  />
                </div>
              </div>

              {/* Username */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">
                  Username <span className="text-muted-foreground/50">(public)</span>
                </label>
                <div className="relative">
                  <input
                    type="text" value={username}
                    onChange={(e) => handleUsernameChange(e.target.value)}
                    placeholder="your_username"
                    className={cn(
                      "w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors font-mono",
                      fieldErrors.username ? "border-red-300 ring-1 ring-red-200" : "border-border"
                    )}
                    disabled={submitting}
                    autoComplete="username"
                  />
                  {usernameStatus !== "idle" && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2">
                      {usernameStatus === "checking" && <Loader2Icon size={14} className="animate-spin text-muted-foreground" />}
                      {usernameStatus === "available" && <CheckIcon size={14} className="text-green-500" />}
                      {usernameStatus === "taken" && <XIcon size={14} className="text-red-500" />}
                    </span>
                  )}
                </div>
                {fieldErrors.username && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.username}</p>}
                {usernameStatus === "available" && <p className="text-xs text-green-600 mt-1 ml-1">Username available</p>}
                {usernameStatus === "taken" && <p className="text-xs text-red-500 mt-1 ml-1">Username already taken</p>}
              </div>

              {/* Password */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(""); setFieldErrors(f => ({ ...f, password: "" })); }}
                    placeholder="Min. 8 characters with letters & numbers"
                    className={cn(
                      "w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors pr-10",
                      fieldErrors.password ? "border-red-300 ring-1 ring-red-200" : "border-border"
                    )}
                    disabled={submitting}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                  </button>
                </div>
                {pwStrength && (
                  <div className="flex items-center gap-2 mt-1.5">
                    <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                      <div className={cn(
                        "h-full rounded-full transition-all",
                        pwStrength.score <= 2 ? "w-1/3 bg-red-500" : pwStrength.score <= 4 ? "w-2/3 bg-amber-500" : "w-full bg-green-500"
                      )} />
                    </div>
                    <span className={cn("text-[10px] font-medium", pwStrength.color)}>{pwStrength.label}</span>
                  </div>
                )}
                {fieldErrors.password && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.password}</p>}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors(f => ({ ...f, confirmPassword: "" })); }}
                  placeholder="Re-enter your password"
                  className={cn(
                    "w-full px-4 py-3 rounded-xl border bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors",
                    fieldErrors.confirmPassword ? "border-red-300 ring-1 ring-red-200" : "border-border"
                  )}
                  disabled={submitting}
                  autoComplete="new-password"
                />
                {fieldErrors.confirmPassword && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.confirmPassword}</p>}
              </div>

              {/* Country */}
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">Country</label>
                <select
                  value={country}
                  onChange={(e) => { setCountry(e.target.value); setFieldErrors(f => ({ ...f, country: "" })); }}
                  className={cn(
                    "w-full px-4 py-3 rounded-xl border bg-white text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors",
                    fieldErrors.country ? "border-red-300 ring-1 ring-red-200" : "border-border"
                  )}
                  disabled={submitting}
                >
                  <option value="">Select country...</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {fieldErrors.country && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.country}</p>}
              </div>

              {/* Terms */}
              <div>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => { setAgreedToTerms(e.target.checked); setFieldErrors(f => ({ ...f, terms: "" })); }}
                    className="mt-0.5 w-4 h-4 rounded border-border text-primary focus:ring-primary/20"
                    disabled={submitting}
                  />
                  <span className="text-xs text-muted-foreground leading-relaxed">
                    I agree to the{" "}
                    <Link href="/legal/terms" className="text-primary hover:underline font-medium">Terms of Service</Link>
                    {" "}and{" "}
                    <Link href="/legal/privacy-policy" className="text-primary hover:underline font-medium">Privacy Policy</Link>
                  </span>
                </label>
                {fieldErrors.terms && <p className="text-xs text-red-500 mt-1 ml-1">{fieldErrors.terms}</p>}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitting || !email || !password || !confirmPassword || !username || !country || !agreedToTerms}
                className="w-full bg-gradient-brand text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting ? "Creating Account..." : <>Create Account <ArrowRightIcon size={16} /></>}
              </button>
            </form>
          )}

          {/* Divider + Google */}
          <div className="flex items-center gap-4 my-6">
            <hr className="flex-1 border-border" />
            <span className="text-xs text-muted-foreground">Or continue with</span>
            <hr className="flex-1 border-border" />
          </div>

          <button
            type="button"
            className="w-full border-2 border-border rounded-xl py-3 flex items-center justify-center gap-3 hover:border-gray-400 hover:bg-gray-50 transition-all font-medium text-sm"
            disabled={submitting}
            onClick={handleGoogleSignIn}
          >
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          {/* Guest / Footer */}
          <div className="text-center mt-4">
            <Link href="/app" className="text-xs text-muted-foreground hover:text-primary transition-colors">
              <span className="text-primary font-medium underline">Continue as guest</span> — dev mode only
            </Link>
          </div>

          <div className="text-center mt-6">
            <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
              <Link href="/legal/privacy-policy" className="hover:text-foreground">Privacy Policy</Link>
              <span>·</span>
              <Link href="/legal/terms" className="hover:text-foreground">Terms of Service</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── SSR-safe export with Suspense boundary ────────────────
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <Loader2Icon size={24} className="text-primary animate-spin" />
        <span className="ml-2 text-sm text-muted-foreground">Suspense loading... (v3)</span>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { cn } from "@/lib/utils";
import { ArrowRightIcon, ArrowLeftIcon, CheckIcon } from "lucide-react";

// ── Constants ─────────────────────────────────────────────
const INTENT_OPTIONS = [
  { value: "preparing_for_interview", label: "Preparing for an upcoming interview", icon: "🎯", description: "I have an interview coming up and need to practice" },
  { value: "changing_jobs", label: "Changing jobs / exploring new roles", icon: "💼", description: "I'm looking for new opportunities in finance" },
  { value: "seeking_internship", label: "Seeking an internship", icon: "🎓", description: "I'm a student looking for internship positions" },
  { value: "general_skill_building", label: "General skill-building", icon: "📚", description: "I want to improve my finance knowledge overall" },
  { value: "other", label: "Other", icon: "💡", description: "Something else brings me here" },
];

const TIMEFRAME_OPTIONS = [
  { value: "less_than_month", label: "Less than a month", icon: "⚡", description: "I need to prepare quickly" },
  { value: "1_3_months", label: "1–3 months", icon: "📅", description: "I have some time to prepare" },
  { value: "3_6_months", label: "3–6 months", icon: "🗓️", description: "I'm planning ahead" },
  { value: "6_plus_months", label: "6+ months", icon: "🚀", description: "I'm in it for the long haul" },
];

// ── Component ─────────────────────────────────────────────
export default function OnboardingPage() {
  const router = useRouter();
  const { user, getIdToken } = useFirebaseAuth(); // getIdToken used below for profile save
  const [step, setStep] = useState(1);
  const [intent, setIntent] = useState("");
  const [otherExplanation, setOtherExplanation] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleComplete = async () => {
    if (!intent || !timeframe) return;
    // Require explanation when "Other" is selected
    if (intent === "other" && otherExplanation.trim().length < 3) {
      setError("Please describe what brings you here (at least 3 characters).");
      return;
    }
    setSubmitting(true); setError("");

    try {
      // Save onboarding data to Firestore via profile API
      const idToken = await getIdToken();
      if (idToken) {
        await fetch("/api/users/profile", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            onboarding: {
              intent,
              otherExplanation: intent === "other" ? otherExplanation.trim() : undefined,
              timeframe,
              completed: true,
              completedAt: new Date().toISOString(),
            },
          }),
        });
      }
    } catch (e) {
      console.warn("[Onboarding] Failed to save to Firestore, saved locally:", e);
    }

    // Save locally too for resilience
    try {
      localStorage.setItem("ib_onboarding", JSON.stringify({
        intent,
        otherExplanation: intent === "other" ? otherExplanation.trim() : undefined,
        timeframe,
        completedAt: new Date().toISOString(),
      }));
    } catch { /* ignore */ }

    router.push("/app");
  };

  // No skip — onboarding is mandatory after verification

  // If not signed in, redirect
  if (!user || user.isGuest) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please create an account first.</p>
          <a href="/auth/login?mode=signup" className="text-primary font-medium hover:underline">Go to Sign Up</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-hero">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg">
          {/* Progress */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {[1, 2].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all",
                  s <= step ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                )}>
                  {s < step ? <CheckIcon size={14} /> : s}
                </div>
                {s < 2 && <div className={cn("w-12 h-0.5 rounded transition-all", s < step ? "bg-primary" : "bg-muted")} />}
              </div>
            ))}
          </div>

          {/* Step 1: Intent */}
          {step === 1 && (
            <>
              <h1 className="text-2xl font-bold text-foreground mb-1 text-center">What brings you here?</h1>
              <p className="text-sm text-muted-foreground mb-6 text-center">Help us tailor your experience</p>

              <div className="space-y-3">
                {INTENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setIntent(opt.value)}
                    className={cn(
                      "w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-4",
                      intent === opt.value
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border bg-white hover:border-gray-300 hover:bg-gray-50"
                    )}
                  >
                    <span className="text-2xl shrink-0 mt-0.5">{opt.icon}</span>
                    <div>
                      <div className="font-medium text-foreground text-sm">{opt.label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                    </div>
                    {intent === opt.value && (
                      <CheckIcon size={18} className="text-primary shrink-0 ml-auto mt-1" />
                    )}
                  </button>
                ))}
              </div>

              {/* "Other" explanation — required when selecting Other */}
              {intent === "other" && (
                <div className="mt-4">
                  <label className="text-xs font-medium text-foreground block mb-1.5">
                    Please describe what brings you here <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={otherExplanation}
                    onChange={(e) => { setOtherExplanation(e.target.value); setError(""); }}
                    placeholder="Tell us about your goals and what you're looking for..."
                    className="w-full border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors resize-none"
                    rows={3}
                    maxLength={500}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">{otherExplanation.length}/500 characters</p>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-4 text-sm text-red-700">{error}</div>
              )}

              <div className="flex items-center justify-end mt-8">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={!intent || (intent === "other" && otherExplanation.trim().length < 3)}
                  className="bg-gradient-brand text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  Continue <ArrowRightIcon size={14} />
                </button>
              </div>
            </>
          )}

          {/* Step 2: Timeframe */}
          {step === 2 && (
            <>
              <h1 className="text-2xl font-bold text-foreground mb-1 text-center">How long will you use InterviewBanker?</h1>
              <p className="text-sm text-muted-foreground mb-6 text-center">So we can suggest the right plan for you</p>

              <div className="space-y-3">
                {TIMEFRAME_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTimeframe(opt.value)}
                    className={cn(
                      "w-full text-left p-4 rounded-xl border-2 transition-all flex items-start gap-4",
                      timeframe === opt.value
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border bg-white hover:border-gray-300 hover:bg-gray-50"
                    )}
                  >
                    <span className="text-2xl shrink-0 mt-0.5">{opt.icon}</span>
                    <div>
                      <div className="font-medium text-foreground text-sm">{opt.label}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{opt.description}</div>
                    </div>
                    {timeframe === opt.value && (
                      <CheckIcon size={18} className="text-primary shrink-0 ml-auto mt-1" />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between mt-8">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                >
                  <ArrowLeftIcon size={14} /> Back
                </button>
                <button
                  type="button"
                  onClick={handleComplete}
                  disabled={!timeframe || submitting}
                  className="bg-gradient-brand text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {submitting ? "Setting up..." : <>Get Started <ArrowRightIcon size={14} /></>}
                </button>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-4 text-sm text-red-700">{error}</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

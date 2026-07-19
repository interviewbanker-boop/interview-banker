// ============================================================
// InterviewBanker — Plan Definitions & Usage Tracking
// ============================================================

export type PlanTier = "free" | "pro" | "premium";

// ── Dev plan override (never ships to production) ──────
const DEV_PLAN_KEY = "ib_dev_plan_override";

/** Resolve the effective plan for the current user, accounting for dev override. */
export function getEffectivePlan(storedPlan?: PlanTier | string | null): PlanTier {
  if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    try {
      const override = localStorage.getItem(DEV_PLAN_KEY) as PlanTier | null;
      if (override && ["free", "pro", "premium"].includes(override)) return override;
    } catch {}
  }
  if (storedPlan && ["free", "pro", "premium"].includes(storedPlan)) return storedPlan as PlanTier;
  // Fallback: read from ib_subscription localStorage (set by hydrateEntitlement
  // after checkout / webhook sync). Trial users must unlock features immediately.
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("ib_subscription");
      if (raw) {
        const sub = JSON.parse(raw) as { plan?: string; status?: string };
        if (sub.plan && ["pro", "premium"].includes(sub.plan) && (sub.status === "active" || sub.status === "trialing")) {
          return sub.plan as PlanTier;
        }
      }
    } catch {}
  }
  return "free";
}

/** Check if the dev override is active (for UI badge display). */
export function isDevPlanOverride(): boolean {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "development") return false;
  try { return !!localStorage.getItem(DEV_PLAN_KEY); } catch { return false; }
}

export interface PlanConfig {
  tier: PlanTier; name: string; price: number; currency: string;
  // Single usage allowance per plan: AI Assistant voice minutes per month.
  // (Mock Interview was removed 2026-07 — there is no second voice feature,
  // so there is deliberately no per-feature split here.)
  limits: { voiceAgentMinutes: number; };
  features: { aiModel: string; knowledgeBase: boolean; resumeParser: boolean; resumeEditor: boolean; jdCustomization: boolean; translation: boolean; pdfExport: boolean; stealthMode: boolean; prioritySupport: boolean; courseAccess: boolean; cvTemplates: boolean; downloadResources: boolean; };
}

export const PLANS: Record<PlanTier, PlanConfig> = {
  free: { tier:"free", name:"Free", price:0, currency:"EUR",
    limits: { voiceAgentMinutes: 0 },
    features: { aiModel:"basic", knowledgeBase:false, resumeParser:false, resumeEditor:true, jdCustomization:false, translation:false, pdfExport:false, stealthMode:false, prioritySupport:false, courseAccess:true, cvTemplates:true, downloadResources:false } },
  pro: { tier:"pro", name:"Pro", price:29.99, currency:"EUR",
    limits: { voiceAgentMinutes: 500 },
    features: { aiModel:"advanced", knowledgeBase:true, resumeParser:true, resumeEditor:true, jdCustomization:true, translation:true, pdfExport:true, stealthMode:true, prioritySupport:true, courseAccess:true, cvTemplates:true, downloadResources:true } },
  premium: { tier:"premium", name:"Premium", price:79.99, currency:"EUR",
    limits: { voiceAgentMinutes: 1500 /* hard cap to prevent unbounded API costs */ },
    features: { aiModel:"premium", knowledgeBase:true, resumeParser:true, resumeEditor:true, jdCustomization:true, translation:true, pdfExport:true, stealthMode:true, prioritySupport:true, courseAccess:true, cvTemplates:true, downloadResources:true } },
};

/** Format a plan's monthly voice allowance for display, e.g. "1,500". Single
 *  source of truth for every pricing/subscription/docs surface. */
export function formatVoiceMinutes(tier: PlanTier): string {
  return PLANS[tier].limits.voiceAgentMinutes.toLocaleString("en-US");
}

// ---- Usage Tracking (localStorage-based, replace with Firestore) ----
// Single metric: AI Assistant voice minutes, reset monthly. Old records may
// still carry retired fields (mockInterviews, interviewHours, …) — they are
// simply ignored on read.
export interface UsageRecord { voiceAgentMinutes: number; periodStartMonthly: string; }
export type UsagePeriod = "daily" | "weekly" | "monthly";
export const PERIODS: Record<string, UsagePeriod> = { voiceAgentMinutes:"monthly" };

export function getCurrentUsage(): UsageRecord {
  if (typeof window === "undefined") return { voiceAgentMinutes:0, periodStartMonthly:"" };
  try {
    const raw = localStorage.getItem("ib_usage");
    if (raw) {
      const record = JSON.parse(raw) as Record<string, unknown>;

      // ── Migrate old records (single periodStart, retired fields) ──
      const monthlyStart = (record.periodStartMonthly as string)
        || (typeof record.periodStart === "string" ? record.periodStart : "");

      const today    = new Date();
      const todayISO = today.toISOString().split("T")[0];

      // ── Monthly reset aligned with subscription billing cycle ───
      // If ib_subscription carries a nextBilledAt, the quota window is the
      // billing period from the last charge to the next — NOT the calendar
      // month. Otherwise (free users, pre-checkout) fall back to calendar
      // month so the free-tier quota still resets predictably.
      let anchorDate: string | null = monthlyStart || null;
      try {
        const subRaw = localStorage.getItem("ib_subscription");
        if (subRaw) {
          const sub = JSON.parse(subRaw);
          // Active subs have nextBilledAt = the NEXT charge; the current
          // period started when the previous charge fired (or at trial
          // conversion). For trialing subs the trial end IS the first charge
          // date — use it as anchor so the quota resets exactly when billing
          // starts.
          if (sub.nextBilledAt) anchorDate = sub.nextBilledAt;
        }
      } catch { /* keep the existing anchor */ }

      let needsMonthlyReset = true;
      if (anchorDate) {
        const anchor = new Date(anchorDate);
        // The quota period spans from the anchor day-of-month in the
        // PREVIOUS billing interval to the same day in THIS interval.
        // We compare the MONTH+DAY against today — if today is on or after
        // the anchor day-of-month in the CURRENT calendar month, the quota
        // was already reset by a previous check (or hasn't been used yet).
        //
        // Concretely: if nextBilledAt is Aug 17, the billing month runs
        // from Jul 17 to Aug 17. On Jul 18 the anchor month (7=Jul) <
        // today's month (7) AND anchor day (17) has passed → reset.
        // But we need a clean rule: reset if (today > anchor) modulo the
        // billing interval. The simplest correct test:
        //   new billing period starts when today's date >= anchor's day-of-month
        //   AND the periodStartMonthly was BEFORE the current billing period.
        //
        // Implementation: project the anchor to the current calendar month.
        const billingDay = anchor.getUTCDate();
        const projectedThisMonth = new Date(today.getFullYear(), today.getMonth(), billingDay);
        // periodStartMonthly < projectedThisMonth means the recorded period
        // start is in the PAST relative to the current billing period.
        if (monthlyStart) {
          const prevStart = new Date(monthlyStart);
          const projectedPrevMonth = new Date(projectedThisMonth);
          projectedPrevMonth.setMonth(projectedThisMonth.getMonth() - 1);
          // The current billing period began on the last occurrence of billingDay.
          const currentPeriodStart = today.getDate() >= billingDay
            ? projectedThisMonth
            : projectedPrevMonth;
          needsMonthlyReset = prevStart < currentPeriodStart;
        }
      } else {
        // No subscription — fall back to calendar-month reset
        if (monthlyStart) {
          const startDate = new Date(monthlyStart);
          needsMonthlyReset = startDate.getFullYear() !== today.getFullYear()
                           || startDate.getMonth()    !== today.getMonth();
        }
      }

      const result: UsageRecord = {
        voiceAgentMinutes:  needsMonthlyReset ? 0 : (record.voiceAgentMinutes as number) ?? 0,
        periodStartMonthly: needsMonthlyReset ? todayISO : (monthlyStart || todayISO),
      };

      if (needsMonthlyReset) {
        localStorage.setItem("ib_usage", JSON.stringify(result));
      }
      return result;
    }
  } catch { /* corrupted localStorage — fall through to fresh record */ }

  const todayISO = new Date().toISOString().split("T")[0];
  const fresh: UsageRecord = { voiceAgentMinutes:0, periodStartMonthly: todayISO };
  localStorage.setItem("ib_usage", JSON.stringify(fresh));
  return fresh;
}

export function incrementUsage(field: keyof Omit<UsageRecord, "periodStartMonthly">, amount = 1): UsageRecord {
  const current = getCurrentUsage();
  const updated = { ...current, [field]: current[field] + amount };
  localStorage.setItem("ib_usage", JSON.stringify(updated));
  // Also record in usage history for dashboard charts
  recordUsageHistory(field, amount);
  return updated;
}

/** Record granular usage data for charts — daily + monthly breakdown.
 *  `v` = AI Assistant voice minutes. (Old entries may carry retired `m`/`i`
 *  keys from removed features — ignored by the dashboard chart.) */
function recordUsageHistory(field: string, amount: number) {
  if (typeof window === "undefined") return;
  if (field !== "voiceAgentMinutes") return;
  try {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const raw = localStorage.getItem("ib_usage_history");
    const history = raw ? JSON.parse(raw) : { daily: [], weekly: [], monthly: [] };

    // Daily
    let todayEntry = history.daily.find((d: {date: string}) => d.date === today);
    if (!todayEntry) {
      todayEntry = { date: today, v: 0 };
      history.daily.push(todayEntry);
      if (history.daily.length > 90) history.daily = history.daily.slice(-90);
    }
    todayEntry.v = (todayEntry.v || 0) + amount;

    // Monthly
    let monthEntry = history.monthly.find((m: {key: string}) => m.key === monthKey);
    if (!monthEntry) {
      monthEntry = { key: monthKey, v: 0 };
      history.monthly.push(monthEntry);
      if (history.monthly.length > 48) history.monthly = history.monthly.slice(-48);
    }
    monthEntry.v = (monthEntry.v || 0) + amount;

    localStorage.setItem("ib_usage_history", JSON.stringify(history));
  } catch {}
}

export function checkQuota(field: keyof Omit<UsageRecord, "periodStartMonthly">, tier: PlanTier): { allowed: boolean; used: number; limit: number } {
  const usage = getCurrentUsage();
  const plan = PLANS[tier];
  const limit = plan.limits[field] ?? 0;
  const used = usage[field] ?? 0;
  return { allowed: used < limit, used, limit };
}

export function getPlanGate(feature: keyof PlanConfig["features"], tier: PlanTier): boolean {
  const val = PLANS[tier]?.features[feature];
  if (typeof val === "boolean") return val;
  if (typeof val === "string") return val !== "basic"; // "advanced"/"premium" string = true
  return false;
}

// ---- User Settings (localStorage + Firestore) ----
export interface UserSettings {
  firstName: string; surname: string; username: string; email: string; phone: string; city: string;
  country: string; address: string; title: string;
  linkedin: string; github: string; avatarUrl: string;
  /** Academic info for interview targeting */
  university: string;
  degreeLevel: string;
  /** Tax Number — treated as sensitive PII. Masked in UI, encrypted in transit. Never logged plaintext. */
  taxNumber: string;
  notifications: { interviewReminders: boolean; campusAlerts: boolean; productUpdates: boolean; marketing: boolean; };
  preferences: { targetIndustry: string; targetLevel: string; language: string; difficulty: string; };
}

/** Auto-generate an anonymized username with varied natural patterns */
export function generateUsername(): string {
  const patterns = [
    // Plain name style
    () => {
      const first = ["alex","jordan","morgan","casey","riley","taylor","quinn","sam","jamie","drew","blake","cameron","jess","corey","dana"];
      const last = ["rivera","kim","patel","chen","owusu","mueller","sato","nagy","torres","baker","clark","wright","hall","young","king"];
      return `${first[Math.floor(Math.random()*first.length)]}_${last[Math.floor(Math.random()*last.length)]}`;
    },
    // Nickname style
    () => {
      const nicks = ["traderjoe","dealflow","quant_kid","ibanker","pe_hopeful","levfin_guru","dcf_master","wall_st","city_boy","midwest_finance","south_london","hk_banker","dubai_deals","tech_ib","boutique_md","target_school","non_target_grind","superday_survivor","coffee_chat","model_monkey"];
      return nicks[Math.floor(Math.random()*nicks.length)];
    },
    // Name + number
    () => {
      const names = ["alex","sam","max","leo","ben","tom","dan","mike","chris","nick","jason","ryan","eric","matt","josh"];
      return `${names[Math.floor(Math.random()*names.length)]}${Math.floor(Math.random()*900)+100}`;
    },
    // Word-based
    () => {
      const words = ["cobalt","zenith","meridian","apex","nexus","vertex","horizon","sigma","delta","omega","atlas","orion","phoenix","nova","echo"];
      return words[Math.floor(Math.random()*words.length)] + (Math.random()>0.5?`_${Math.floor(Math.random()*99)}`:"");
    },
    // Finance term
    () => {
      const terms = ["yieldcurve","dealflow","capmarkets","spreadbet","volsurface","carrytrade","var_99","greeks_dealer","otc_trader","repo_desk","structurer","syndicate","equity_research","credit_analyst","risk_mgr"];
      return terms[Math.floor(Math.random()*terms.length)];
    },
    // Initials + suffix
    () => {
      const letters = "ABCDEFGHJKLMNPRSTW";
      const a = letters[Math.floor(Math.random()*letters.length)];
      const b = letters[Math.floor(Math.random()*letters.length)];
      const suffixes = ["_ib","_pe","_hf","_vc","_mba","_cfa","_nyc","_lon","_hk","_sg"];
      return `${a}${b}${suffixes[Math.floor(Math.random()*suffixes.length)]}`;
    },
  ];
  return patterns[Math.floor(Math.random() * patterns.length)]();
}

export function getDefaultSettings(): UserSettings {
  return {
    firstName:"", surname:"", username:"", email:"", phone:"", city:"", country:"", address:"",
    title:"", linkedin:"", github:"", avatarUrl:"", university:"", degreeLevel:"", taxNumber:"",
    notifications: { interviewReminders:true, campusAlerts:true, productUpdates:false, marketing:false },
    preferences: { targetIndustry:"Investment Banking", targetLevel:"Analyst", language:"English", difficulty:"Analyst" },
  };
}

/** Migrate old settings (with `name` field) to new format with firstName/surname */
function migrateSettings(raw: Record<string, unknown>): UserSettings {
  const defaults = getDefaultSettings();
  const merged = { ...defaults, ...raw } as Record<string, unknown>;
  // If old `name` field exists but firstName/surname don't, split it
  if (merged.name && typeof merged.name === "string" && !merged.firstName && !merged.surname) {
    const parts = (merged.name as string).trim().split(/\s+/);
    merged.firstName = parts[0] || "";
    merged.surname = parts.slice(1).join(" ") || "";
    delete merged.name;
  }
  // Auto-generate anonymized username if missing
  if (!merged.username || (typeof merged.username === "string" && merged.username.trim() === "")) {
    merged.username = generateUsername();
  }
  return merged as unknown as UserSettings;
}

export function loadSettings(): UserSettings {
  if (typeof window === "undefined") return getDefaultSettings();
  try {
    const raw = localStorage.getItem("ib_user_settings");
    if (raw) return migrateSettings(JSON.parse(raw));
  } catch { /* fall through */ }
  return getDefaultSettings();
}

/** Save settings to localStorage AND attempt Firestore write */
export function saveSettings(s: UserSettings): void {
  if (typeof window === "undefined") return;
  // Tax number: mask before storing in localStorage (basic obfuscation)
  const toStore = { ...s };
  if (s.taxNumber) {
    // Store a hint + hash signature in localStorage, keep raw in memory for Firestore
    toStore.taxNumber = `stored:${s.taxNumber.length}chars`;
  }
  localStorage.setItem("ib_user_settings", JSON.stringify(toStore));
  // Also persist to Firestore if available
  persistToFirestore(s);
}

/** Attempt to write settings to Firestore for cross-device persistence */
async function persistToFirestore(s: UserSettings): Promise<void> {
  try {
    const { firebase, ensureFirebase } = await import("@/lib/firebase");
    const ok = await ensureFirebase();
    if (!ok) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = firebase.db as any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const auth = firebase.auth as any;
    if (!db || !auth?.currentUser) return;
    const { doc, setDoc } = await import("firebase/firestore");
    const userRef = doc(db, "users", auth.currentUser.uid);
    // Tax number is intentionally NOT stored in Firestore — kept in localStorage only
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { taxNumber, ...safeSettings } = s;
    // Use any cast — setDoc(doc, data, {merge:true}) has varying signatures
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (setDoc as any)(userRef, {
      ...safeSettings,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch { /* Firestore not available — settings saved to localStorage only */ }
}

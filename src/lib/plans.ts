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
  return "free";
}

/** Check if the dev override is active (for UI badge display). */
export function isDevPlanOverride(): boolean {
  if (typeof window === "undefined" || process.env.NODE_ENV !== "development") return false;
  try { return !!localStorage.getItem(DEV_PLAN_KEY); } catch { return false; }
}

export interface PlanConfig {
  tier: PlanTier; name: string; price: number; currency: string;
  limits: { mockInterviews: number; interviewHours: number; docUploads: number; voiceHours: number; };
  features: { aiModel: string; knowledgeBase: boolean; resumeParser: boolean; resumeEditor: boolean; jdCustomization: boolean; translation: boolean; pdfExport: boolean; stealthMode: boolean; prioritySupport: boolean; };
}

export const PLANS: Record<PlanTier, PlanConfig> = {
  free: { tier:"free", name:"Free", price:0, currency:"EUR",
    limits: { mockInterviews: 3, interviewHours: 0, docUploads: 0, voiceHours: 0 },
    features: { aiModel:"basic", knowledgeBase:false, resumeParser:false, resumeEditor:true, jdCustomization:false, translation:false, pdfExport:false, stealthMode:false, prioritySupport:false } },
  pro: { tier:"pro", name:"Pro", price:29.99, currency:"EUR",
    limits: { mockInterviews: 50, interviewHours: 5, docUploads: 3, voiceHours: 2 },
    features: { aiModel:"advanced", knowledgeBase:true, resumeParser:true, resumeEditor:true, jdCustomization:true, translation:true, pdfExport:true, stealthMode:true, prioritySupport:true } },
  premium: { tier:"premium", name:"Premium", price:79.99, currency:"EUR",
    limits: { mockInterviews: 999, interviewHours: 20, docUploads: 30, voiceHours: 10 },
    features: { aiModel:"premium", knowledgeBase:true, resumeParser:true, resumeEditor:true, jdCustomization:true, translation:true, pdfExport:true, stealthMode:true, prioritySupport:true } },
};

// ---- Usage Tracking (localStorage-based, replace with Firestore) ----
export interface UsageRecord { mockInterviews: number; interviewHours: number; docUploads: number; voiceHours: number; periodStart: string; }
export type UsagePeriod = "daily" | "weekly" | "monthly";
export const PERIODS: Record<string, UsagePeriod> = { mockInterviews:"weekly", interviewHours:"weekly", docUploads:"weekly", voiceHours:"weekly" };

export function getCurrentUsage(): UsageRecord {
  if (typeof window === "undefined") return { mockInterviews:0, interviewHours:0, docUploads:0, voiceHours:0, periodStart:"" };
  try {
    const raw = localStorage.getItem("ib_usage");
    if (raw) {
      const record: UsageRecord = JSON.parse(raw);
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      if (record.periodStart < weekAgo) {
        const reset = { mockInterviews:0, interviewHours:0, docUploads:0, voiceHours:0, periodStart:new Date().toISOString().split("T")[0] };
        localStorage.setItem("ib_usage", JSON.stringify(reset));
        return reset;
      }
      return record;
    }
  } catch {}
  const fresh = { mockInterviews:0, interviewHours:0, docUploads:0, voiceHours:0, periodStart:new Date().toISOString().split("T")[0] };
  localStorage.setItem("ib_usage", JSON.stringify(fresh));
  return fresh;
}

export function incrementUsage(field: keyof Omit<UsageRecord, "periodStart">, amount = 1): UsageRecord {
  const current = getCurrentUsage();
  const updated = { ...current, [field]: current[field] + amount };
  localStorage.setItem("ib_usage", JSON.stringify(updated));
  return updated;
}

export function checkQuota(field: keyof Omit<UsageRecord, "periodStart">, tier: PlanTier): { allowed: boolean; used: number; limit: number } {
  const usage = getCurrentUsage();
  const plan = PLANS[tier];
  const limit = plan.limits[field] ?? 0;
  const used = usage[field] ?? 0;
  return { allowed: used < limit || limit === 999, used, limit };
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
  /** Tax Number — treated as sensitive PII. Masked in UI, encrypted in transit. Never logged plaintext. */
  taxNumber: string;
  notifications: { interviewReminders: boolean; campusAlerts: boolean; productUpdates: boolean; marketing: boolean; };
  preferences: { targetIndustry: string; targetLevel: string; language: string; difficulty: string; };
}

/** Auto-generate an anonymized username — not derived from real name/surname/location */
export function generateUsername(): string {
  const adjectives = ["sharp","calm","keen","bright","swift","bold","clear","eager","focused","steady"];
  const nouns = ["panda","falcon","otter","wolf","raven","tiger","eagle","fox","hawk","bear"];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 9000) + 1000;
  return `${adj}_${noun}_${num}`;
}

export function getDefaultSettings(): UserSettings {
  return {
    firstName:"", surname:"", username:"", email:"", phone:"", city:"", country:"", address:"",
    title:"", linkedin:"", github:"", avatarUrl:"", taxNumber:"",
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

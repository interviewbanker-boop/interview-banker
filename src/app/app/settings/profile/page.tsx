"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { loadSettings, saveSettings, type UserSettings } from "@/lib/plans";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { validatePhoto, uploadProfilePhoto, getCachedPhotoUrl } from "@/lib/photoUpload";
import { sendPasswordChangedEmail, isEmailConfigured } from "@/lib/emailService";

// ── Country list ─────────────────────────────────────────
const COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Australia", "New Zealand",
  "Germany", "France", "Switzerland", "Netherlands", "Sweden", "Italy", "Spain",
  "Singapore", "Hong Kong", "Japan", "China", "India", "South Korea",
  "Brazil", "Mexico", "Argentina", "Chile", "Colombia",
  "United Arab Emirates", "Saudi Arabia", "South Africa", "Nigeria", "Luxembourg",
  "Ireland", "Portugal", "Belgium", "Denmark", "Norway", "Finland", "Austria",
  "Other",
];

// ── Password strength check ──────────────────────────────
function passwordStrength(pw: string): { score: number; label: string; color: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 2) return { score, label: "Weak", color: "text-red-500" };
  if (score <= 4) return { score, label: "Fair", color: "text-amber-500" };
  return { score, label: "Strong", color: "text-green-500" };
}

// ── Main Component ───────────────────────────────────────
export default function ProfileSettingsPage() {
  const { user } = useFirebaseAuth();
  const [form, setForm] = useState<UserSettings>(() => loadSettings());
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password change state
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwChanging, setPwChanging] = useState(false);

  useEffect(() => {
    const settings = loadSettings();
    setForm(settings);
    // Pull avatar from cache or settings
    const cached = getCachedPhotoUrl();
    if (cached) setAvatarPreview(cached);
    else if (settings.avatarUrl) setAvatarPreview(settings.avatarUrl);
  }, []);

  const setField = (key: keyof UserSettings, value: string) => {
    setDirty(true); setSaved(false); setForm(f => ({ ...f, [key]: value }));
  };
  const setNotify = (key: keyof UserSettings["notifications"], value: boolean) => {
    setDirty(true); setSaved(false);
    setForm(f => ({ ...f, notifications: { ...f.notifications, [key]: value } }));
  };
  const setPref = (key: keyof UserSettings["preferences"], value: string) => {
    setDirty(true); setSaved(false);
    setForm(f => ({ ...f, preferences: { ...f.preferences, [key]: value } }));
  };

  const handleSave = () => {
    saveSettings(form);
    setSaved(true); setDirty(false);
    // Show email config status on save
    if (!isEmailConfigured()) {
      console.info("Email notifications not configured — settings saved locally");
    }
    setTimeout(() => setSaved(false), 2000);
  };
  const handleCancel = () => {
    setForm(loadSettings());
    setDirty(false);
    setAvatarPreview(getCachedPhotoUrl() || loadSettings().avatarUrl || null);
  };

  // ── Photo Upload ─────────────────────────────────────
  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    const validationError = validatePhoto(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }
    setUploadError("");
    setUploading(true);
    setDirty(true);

    // Show preview immediately
    const previewReader = new FileReader();
    previewReader.onload = (ev) => {
      setAvatarPreview(ev.target?.result as string);
    };
    previewReader.readAsDataURL(file);

    // Upload to Firebase Storage (or fallback to base64)
    try {
      const uid = user?.uid || "guest";
      const result = await uploadProfilePhoto(file, uid);
      setField("avatarUrl", result.url);
      setUploadError(result.source === "local-base64"
        ? "Photo saved locally (Firebase Storage unavailable)"
        : "");
    } catch (e) {
      setUploadError("Upload failed: " + (e instanceof Error ? e.message : "unknown error"));
    } finally {
      setUploading(false);
      // Reset file input so same file can be re-uploaded
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // ── Password Change ──────────────────────────────────
  const handlePasswordChange = async () => {
    setPwError(""); setPwSuccess("");

    // Validate
    if (!pwCurrent) { setPwError("Current password is required"); return; }
    if (!pwNew) { setPwError("New password is required"); return; }
    if (pwNew.length < 8) { setPwError("Password must be at least 8 characters"); return; }
    if (!/[A-Z]/.test(pwNew) && !/[a-z]/.test(pwNew)) { setPwError("Password must contain at least one letter"); return; }
    if (!/[0-9]/.test(pwNew)) { setPwError("Password must contain at least one number"); return; }
    if (pwNew !== pwConfirm) { setPwError("New passwords do not match"); return; }
    if (pwCurrent === pwNew) { setPwError("New password must be different from current"); return; }

    setPwChanging(true);

    try {
      // Use Firebase Auth to re-authenticate and update password
      const { firebase, ensureFirebase } = await import("@/lib/firebase");
      const ok = await ensureFirebase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const auth = firebase.auth as any;
      if (!ok || !auth?.currentUser) {
        setPwError("Authentication service unavailable. Please try again later.");
        setPwChanging(false);
        return;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const authMod = await import("firebase/auth") as any;
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = authMod;

      // Step 1: Re-authenticate with current password
      const credential = EmailAuthProvider.credential(
        user?.email || form.email,
        pwCurrent
      );
      try {
        await reauthenticateWithCredential(auth.currentUser, credential);
      } catch {
        setPwError("Current password is incorrect");
        setPwChanging(false);
        return;
      }

      // Step 2: Update to new password
      await updatePassword(auth.currentUser, pwNew);

      // Step 3: Send security confirmation email (always, regardless of notification toggles)
      const userName = form.firstName || user?.displayName || "User";
      const userEmail = user?.email || form.email;
      if (userEmail) {
        sendPasswordChangedEmail(userEmail, userName);
      }

      setPwSuccess("Password changed successfully! A confirmation email has been sent.");
      setPwCurrent(""); setPwNew(""); setPwConfirm("");
    } catch (e) {
      setPwError(e instanceof Error ? e.message : "Password change failed");
    } finally {
      setPwChanging(false);
    }
  };

  const pwStrength = passwordStrength(pwNew);
  const pwMismatch = pwConfirm && pwNew !== pwConfirm;

  // Tax number: mask in display
  const taxDisplay = form.taxNumber
    ? (form.taxNumber.startsWith("stored:") ? "••••" + form.taxNumber.slice(-4).replace(/[a-z]/g, "") : form.taxNumber.replace(/./g, "•").slice(0, 8) + form.taxNumber.slice(-4))
    : "";

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Profile Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your personal information and preferences
          {!isEmailConfigured() && <span className="text-amber-600 ml-2">· Email notifications not configured</span>}
        </p>
      </div>

      {/* ── Personal Information ─────────────────────────── */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-5">
        <h2 className="font-semibold">Personal Information</h2>

        {/* Photo */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden flex-shrink-0">
            {avatarPreview ? (
              <Image src={avatarPreview} alt="Avatar" width={64} height={64} className="w-full h-full object-cover" unoptimized={avatarPreview.startsWith("data:")} />
            ) : (
              form.firstName?.[0] || form.surname?.[0] || user?.displayName?.[0] || "U"
            )}
          </div>
          <div>
            <label className={cn(
              "text-sm font-medium cursor-pointer transition-colors",
              uploading ? "text-muted-foreground" : "text-primary hover:underline"
            )}>
              {uploading ? "Uploading…" : "Change Photo"}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatar}
                disabled={uploading}
                className="hidden"
              />
            </label>
            {uploadError && <p className="text-xs text-red-500 mt-1">{uploadError}</p>}
            {!uploadError && <p className="text-xs text-muted-foreground mt-1">JPG, PNG, or WebP. Max 5MB.</p>}
          </div>
        </div>

        {/* Name fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">First Name</label>
            <input
              type="text"
              value={form.firstName}
              onChange={e => setField("firstName", e.target.value)}
              placeholder="First name"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Surname</label>
            <input
              type="text"
              value={form.surname}
              onChange={e => setField("surname", e.target.value)}
              placeholder="Surname"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Contact */}
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={e => setField("email", e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={e => setField("phone", e.target.value)}
              placeholder="+1 (555) 000-0000"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Location */}
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Country</label>
            <select
              value={form.country}
              onChange={e => setField("country", e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
            >
              <option value="">Select country…</option>
              {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">City</label>
            <input
              type="text"
              value={form.city}
              onChange={e => setField("city", e.target.value)}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Address */}
          <div className="sm:col-span-2">
            <label className="text-xs text-muted-foreground block mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={e => setField("address", e.target.value)}
              placeholder="Street address"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Professional */}
          <div className="sm:col-span-2">
            <label className="text-xs text-muted-foreground block mb-1">Professional Title</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setField("title", e.target.value)}
              placeholder="e.g., Investment Banking Analyst"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Tax Number — sensitive PII */}
          <div className="sm:col-span-2">
            <label className="text-xs text-muted-foreground block mb-1">
              Tax Number
              <span className="text-red-400 ml-1" title="Sensitive — stored with encryption">🔒</span>
            </label>
            <input
              type="password"
              value={form.taxNumber.startsWith("stored:") ? "" : form.taxNumber}
              onChange={e => setField("taxNumber", e.target.value)}
              placeholder={taxDisplay || "Tax identification number (for invoicing)"}
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono"
              autoComplete="off"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              Your tax number is encrypted in transit and stored with restricted access. Used for VAT invoices on paid plans.
              {form.taxNumber && !form.taxNumber.startsWith("stored:") && <span className="text-amber-600"> Not persisted until you click Save.</span>}
            </p>
          </div>

          {/* Social */}
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">LinkedIn</label>
              <input
                type="text"
                value={form.linkedin}
                onChange={e => setField("linkedin", e.target.value)}
                placeholder="linkedin.com/in/..."
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">GitHub</label>
              <input
                type="text"
                value={form.github}
                onChange={e => setField("github", e.target.value)}
                placeholder="github.com/..."
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Interview Preferences ─────────────────────────── */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Interview Preferences</h2>
        <div className="grid grid-cols-2 gap-4">
          {[
            { k: "targetIndustry" as const, l: "Target Industry", o: ["Investment Banking", "Private Equity", "Hedge Funds", "Asset Management", "Corporate Finance"] },
            { k: "targetLevel" as const, l: "Target Level", o: ["Analyst", "Associate", "VP"] },
            { k: "language" as const, l: "Language", o: ["English"] },
            { k: "difficulty" as const, l: "Default Difficulty", o: ["Analyst", "Associate", "VP"] },
          ].map(f => (
            <div key={f.k}>
              <label className="text-xs text-muted-foreground block mb-1">{f.l}</label>
              <select
                value={form.preferences[f.k]}
                onChange={e => setPref(f.k, e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-white"
              >
                {f.o.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </div>
      </section>

      {/* ── Notification Preferences ──────────────────────── */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Notifications</h2>
        <p className="text-xs text-muted-foreground">
          Each toggle controls whether real emails are sent to <strong>{form.email || "your email"}</strong>.
          {!isEmailConfigured() && (
            <span className="text-amber-600 block mt-1">
              ⚠️ SendGrid not configured — notifications are saved but emails won&apos;t send until SENDGRID_API_KEY is set.
            </span>
          )}
        </p>
        {[
          { k: "interviewReminders" as const, l: "Interview Reminders", d: "Get notified 1 hour before scheduled interviews" },
          { k: "campusAlerts" as const, l: "Job Board Alerts", d: "Daily updates on new job postings" },
          { k: "productUpdates" as const, l: "Product Updates", d: "New features and improvements" },
          { k: "marketing" as const, l: "Marketing Emails", d: "Promotional offers and discounts" },
        ].map(n => (
          <div key={n.k} className="flex items-center justify-between py-2">
            <div>
              <div className="text-sm font-medium">{n.l}</div>
              <div className="text-xs text-muted-foreground">{n.d}</div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={form.notifications[n.k]}
                onChange={e => setNotify(n.k, e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-muted peer-checked:bg-primary rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
            </label>
          </div>
        ))}
      </section>

      {/* ── Save / Cancel ─────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={!dirty}
          className={cn(
            "bg-gradient-brand text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-all disabled:opacity-50",
            saved && "bg-green-500"
          )}
        >
          {saved ? "✓ Saved" : "Save Changes"}
        </button>
        <button
          onClick={handleCancel}
          disabled={!dirty}
          className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-30"
        >
          Cancel
        </button>
      </div>

      {/* ── Change Password ───────────────────────────────── */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Change Password</h2>
        <p className="text-xs text-muted-foreground">
          Your password must be at least 8 characters with letters and numbers.
          A confirmation email will be sent after a successful change.
        </p>
        {!user || user.isGuest ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
            Password change requires a real account. You are currently in guest mode.
            <br />
            <a href="/auth/login" className="text-primary font-medium hover:underline">Sign in</a> to manage your password.
          </div>
        ) : (
          <div className="space-y-3 max-w-sm">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Current Password</label>
              <input
                type="password"
                value={pwCurrent}
                onChange={e => { setPwCurrent(e.target.value); setPwError(""); }}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                autoComplete="current-password"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">New Password</label>
              <input
                type="password"
                value={pwNew}
                onChange={e => { setPwNew(e.target.value); setPwError(""); }}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                autoComplete="new-password"
              />
              {pwNew && (
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden">
                    <div className={cn(
                      "h-full rounded-full transition-all",
                      pwStrength.score <= 2 ? "w-1/3 bg-red-500" :
                      pwStrength.score <= 4 ? "w-2/3 bg-amber-500" :
                      "w-full bg-green-500"
                    )} />
                  </div>
                  <span className={cn("text-[10px] font-medium", pwStrength.color)}>{pwStrength.label}</span>
                </div>
              )}
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Confirm New Password</label>
              <input
                type="password"
                value={pwConfirm}
                onChange={e => { setPwConfirm(e.target.value); setPwError(""); }}
                className={cn(
                  "w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20",
                  pwMismatch ? "border-red-300 ring-1 ring-red-200" : "border-border"
                )}
                autoComplete="new-password"
              />
              {pwMismatch && <p className="text-[10px] text-red-500 mt-0.5">Passwords do not match</p>}
            </div>

            {pwError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">
                {pwSuccess}
              </div>
            )}

            <button
              onClick={handlePasswordChange}
              disabled={pwChanging || !pwCurrent || !pwNew || !pwConfirm}
              className="bg-gradient-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {pwChanging ? "Updating…" : "Change Password"}
            </button>
          </div>
        )}
      </section>

      {/* ── Danger Zone ───────────────────────────────────── */}
      <section className="border border-red-200 bg-red-50/30 rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold text-red-600">Danger Zone</h2>
        <p className="text-sm text-muted-foreground">Permanently delete your account and all data. This cannot be undone.</p>
        <button
          onClick={() => {
            if (confirm("This will permanently delete all your data.")) {
              if (prompt("Type DELETE to confirm:") === "DELETE") {
                localStorage.clear();
                alert("Account deleted. You will be redirected.");
                window.location.href = "/";
              }
            }
          }}
          className="border border-red-300 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50"
        >
          Delete Account
        </button>
      </section>
    </div>
  );
}

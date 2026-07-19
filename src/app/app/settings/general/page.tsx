"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { cn, passwordStrength, COUNTRIES } from "@/lib/utils";
import { loadSettings, saveSettings, type UserSettings } from "@/lib/plans";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { validatePhoto, uploadProfilePhoto, getCachedPhotoUrl } from "@/lib/photoUpload";
import { sendPasswordChangedEmail, isEmailConfigured } from "@/lib/emailService";

export default function GeneralSettingsPage() {
  const { user } = useFirebaseAuth();
  const [form, setForm] = useState<UserSettings>(() => loadSettings());
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwChanging, setPwChanging] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const settings = loadSettings();
    setForm(settings);
    const cached = getCachedPhotoUrl();
    if (cached) setAvatarPreview(cached);
    else if (settings.avatarUrl) setAvatarPreview(settings.avatarUrl);
  }, []);

  const setField = (key: keyof UserSettings, value: string) => { setDirty(true); setSaved(false); setForm(f => ({ ...f, [key]: value })); };
  const setNotify = (key: keyof UserSettings["notifications"], value: boolean) => { setDirty(true); setSaved(false); setForm(f => ({ ...f, notifications: { ...f.notifications, [key]: value } })); };
  const setPref = (key: keyof UserSettings["preferences"], value: string) => { setDirty(true); setSaved(false); setForm(f => ({ ...f, preferences: { ...f.preferences, [key]: value } })); };

  const handleSave = () => {
    saveSettings(form);
    setSaved(true); setDirty(false);
    if (!isEmailConfigured()) console.info("Email notifications not configured — settings saved locally");
    // Propagate billing info to the REAL Paddle customer record (not just localStorage),
    // so checkout/renewal invoices use the current name/email/country/tax. Best-effort.
    if (user && !user.isGuest) {
      (async () => {
        try {
          const { firebase } = await import("@/lib/firebase");
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const fbAuth = (firebase as any).auth;
          const idToken = fbAuth?.currentUser ? await fbAuth.currentUser.getIdToken() : "";
          if (!idToken) return;
          await fetch("/api/paddle/update-customer", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
            body: JSON.stringify({
              name: `${form.firstName} ${form.surname}`.trim(),
              email: form.email,
              country: form.country,
              city: form.city,
              address: form.address,
              taxNumber: form.taxNumber.startsWith("stored:") ? "" : form.taxNumber,
            }),
          });
        } catch { /* best-effort — settings already saved locally */ }
      })();
    }
    setTimeout(() => setSaved(false), 2000);
  };
  const handleCancel = () => { setForm(loadSettings()); setDirty(false); setAvatarPreview(getCachedPhotoUrl() || loadSettings().avatarUrl || null); };

  // Photo Upload
  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validatePhoto(file);
    if (validationError) { setUploadError(validationError); return; }
    setUploadError(""); setUploading(true); setDirty(true);
    const previewReader = new FileReader();
    previewReader.onload = (ev) => { setAvatarPreview(ev.target?.result as string); };
    previewReader.readAsDataURL(file);
    try {
      const uid = user?.uid || "guest";
      const result = await uploadProfilePhoto(file, uid);
      setField("avatarUrl", result.url);
      setUploadError(result.source === "local-base64" ? "Photo saved locally (Firebase Storage unavailable)" : "");
    } catch (e) {
      setUploadError("Upload failed: " + (e instanceof Error ? e.message : "unknown error"));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Password Change
  const handlePasswordChange = async () => {
    setPwError(""); setPwSuccess("");
    if (!pwCurrent) { setPwError("Current password is required"); return; }
    if (!pwNew) { setPwError("New password is required"); return; }
    if (pwNew.length < 8) { setPwError("Password must be at least 8 characters"); return; }
    if (!/[A-Z]/.test(pwNew) && !/[a-z]/.test(pwNew)) { setPwError("Password must contain at least one letter"); return; }
    if (!/[0-9]/.test(pwNew)) { setPwError("Password must contain at least one number"); return; }
    if (pwNew !== pwConfirm) { setPwError("New passwords do not match"); return; }
    if (pwCurrent === pwNew) { setPwError("New password must be different from current"); return; }
    setPwChanging(true);
    try {
      const { firebase, ensureFirebase } = await import("@/lib/firebase");
      const ok = await ensureFirebase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const auth = firebase.auth as any;
      if (!ok || !auth?.currentUser) { setPwError("Authentication service unavailable."); setPwChanging(false); return; }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const authMod = await import("firebase/auth") as any;
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = authMod;
      const credential = EmailAuthProvider.credential(user?.email || form.email, pwCurrent);
      try { await reauthenticateWithCredential(auth.currentUser, credential); }
      catch { setPwError("Current password is incorrect"); setPwChanging(false); return; }
      await updatePassword(auth.currentUser, pwNew);
      const userName = form.firstName || user?.displayName || "User";
      const userEmail = user?.email || form.email;
      if (userEmail) sendPasswordChangedEmail(userEmail, userName);
      setPwSuccess("Password changed successfully! A confirmation email has been sent.");
      setPwCurrent(""); setPwNew(""); setPwConfirm("");
    } catch (e) { setPwError(e instanceof Error ? e.message : "Password change failed"); }
    finally { setPwChanging(false); }
  };

  // ── Delete Account ─────────────────────────────────────
  const handleDelete = async () => {
    if (deleteConfirmText !== "DELETE") return;
    setDeleting(true);
    try {
      let idToken = "";
      try {
        const { firebase } = await import("@/lib/firebase");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fbAuth = (firebase as any).auth;
        if (fbAuth?.currentUser) { idToken = await fbAuth.currentUser.getIdToken(); }
      } catch {}

      const res = await fetch("/api/users/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Deletion failed");

      localStorage.setItem("ib_account_deletion", JSON.stringify({
        deletedAt: data.deactivatedAt, gracePeriodEnds: data.gracePeriodEnds, status: "pending_deletion",
      }));
      // Confirmation email is sent server-side by /api/users/delete (no client duplicate).

      localStorage.removeItem("gank_user");
      localStorage.removeItem("ib_user_settings");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      try { const { firebase, ensureFirebase } = await import("@/lib/firebase"); await ensureFirebase(); if ((firebase as any).modules?.signOut && (firebase as any).auth) await (firebase as any).modules.signOut((firebase as any).auth); } catch {}
      window.location.href = "/auth/login?deleted=true";
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";
      alert("Failed to process deletion: " + (msg || "Please try again."));
      setDeleting(false);
    }
  };

  const pwStrength = passwordStrength(pwNew);
  const pwMismatch = pwConfirm && pwNew !== pwConfirm;
  const taxDisplay = form.taxNumber
    ? (form.taxNumber.startsWith("stored:") ? "••••" + form.taxNumber.slice(-4).replace(/[a-z]/g, "") : "••••" + form.taxNumber.slice(-4))
    : "";

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">General Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your account and preferences
          {!isEmailConfigured() && <span className="text-amber-600 ml-2">· Email notifications not configured</span>}
        </p>
      </div>

      {/* Personal Information */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-5">
        <h2 className="font-semibold">Personal Information</h2>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden flex-shrink-0">
            {avatarPreview ? (
              <Image src={avatarPreview} alt="Avatar" width={64} height={64} className="w-full h-full object-cover" unoptimized={avatarPreview.startsWith("data:")} />
            ) : (
              form.firstName?.[0] || form.surname?.[0] || user?.displayName?.[0] || "U"
            )}
          </div>
          <div>
            <label className={cn("text-sm font-medium cursor-pointer transition-colors", uploading ? "text-muted-foreground" : "text-primary hover:underline")}>
              {uploading ? "Uploading…" : "Change Photo"}
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatar} disabled={uploading} className="hidden" />
            </label>
            {uploadError && <p className="text-xs text-red-500 mt-1">{uploadError}</p>}
            {!uploadError && <p className="text-xs text-muted-foreground mt-1">JPG, PNG, or WebP. Max 5MB.</p>}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="text-xs text-muted-foreground block mb-1">First Name</label><input type="text" value={form.firstName} onChange={e => setField("firstName", e.target.value)} placeholder="First name" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Surname</label><input type="text" value={form.surname} onChange={e => setField("surname", e.target.value)} placeholder="Surname" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Username <span className="text-muted-foreground/50">(public)</span></label><input type="text" value={form.username} onChange={e => setField("username", e.target.value)} placeholder="your_username" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Email</label><input type="email" value={form.email} onChange={e => setField("email", e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Phone</label><input type="tel" value={form.phone} onChange={e => setField("phone", e.target.value)} placeholder="+1 (555) 000-0000" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Country</label><select value={form.country} onChange={e => setField("country", e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"><option value="">Select country…</option>{COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="text-xs text-muted-foreground block mb-1">City</label><input type="text" value={form.city} onChange={e => setField("city", e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div className="sm:col-span-2"><label className="text-xs text-muted-foreground block mb-1">Address</label><input type="text" value={form.address} onChange={e => setField("address", e.target.value)} placeholder="Street address" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div className="sm:col-span-2"><label className="text-xs text-muted-foreground block mb-1">Professional Title</label><input type="text" value={form.title} onChange={e => setField("title", e.target.value)} placeholder="e.g., Investment Banking Analyst" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">University</label><input type="text" value={form.university || ""} onChange={e => setField("university" as keyof UserSettings, e.target.value)} placeholder="e.g., Harvard University" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Degree Level</label><select value={form.degreeLevel || ""} onChange={e => setField("degreeLevel" as keyof UserSettings, e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"><option value="">Select…</option><option value="Undergraduate">Undergraduate</option><option value="Masters">Masters (MBA/MFin/MA)</option><option value="PhD">PhD</option><option value="Associate">Associate Degree</option><option value="Other">Other</option></select></div>
          <div className="sm:col-span-2">
            <label className="text-xs text-muted-foreground block mb-1">Tax Number <span className="text-red-400 ml-1" title="Sensitive — stored with encryption">🔒</span></label>
            <input type="password" value={form.taxNumber.startsWith("stored:") ? "" : form.taxNumber} onChange={e => setField("taxNumber", e.target.value)} placeholder={taxDisplay || "Tax identification number (for invoicing)"} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono" autoComplete="off" />
            <p className="text-[10px] text-muted-foreground mt-1">Your tax number is encrypted in transit. Used for VAT invoices on paid plans. Not logged in plaintext.</p>
          </div>
          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="text-xs text-muted-foreground block mb-1">LinkedIn</label><input type="text" value={form.linkedin} onChange={e => setField("linkedin", e.target.value)} placeholder="linkedin.com/in/..." className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
            <div><label className="text-xs text-muted-foreground block mb-1">GitHub</label><input type="text" value={form.github} onChange={e => setField("github", e.target.value)} placeholder="github.com/..." className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          </div>
        </div>
      </section>

      {/* Billing Information — used for Paddle invoicing and tax compliance */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Billing Information</h2>
        <p className="text-xs text-muted-foreground">
          This information is used for Paddle invoices, VAT/tax handling, and payment receipts. Keep it accurate — your country determines applicable tax rates.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="text-xs text-muted-foreground block mb-1">Billing Name</label><input type="text" value={`${form.firstName} ${form.surname}`.trim()} readOnly className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-muted/30 text-muted-foreground cursor-not-allowed" placeholder="Set in Personal Information above" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Billing Email</label><input type="text" value={form.email} readOnly className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-muted/30 text-muted-foreground cursor-not-allowed" placeholder="Set in Personal Information above" /></div>
          <div><label className="text-xs text-muted-foreground block mb-1">Country <span className="text-red-400">*</span> <span className="text-muted-foreground/50">(VAT/tax region)</span></label><select value={form.country} onChange={e => setField("country", e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"><option value="">Select country…</option>{COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
          <div><label className="text-xs text-muted-foreground block mb-1">City</label><input type="text" value={form.city} onChange={e => setField("city", e.target.value)} placeholder="City" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div className="sm:col-span-2"><label className="text-xs text-muted-foreground block mb-1">Billing Address</label><input type="text" value={form.address} onChange={e => setField("address", e.target.value)} placeholder="Street address for invoices" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
          <div className="sm:col-span-2"><label className="text-xs text-muted-foreground block mb-1">Tax Number <span className="text-red-400 ml-1" title="Sensitive — stored with encryption">🔒</span></label><input type="password" value={form.taxNumber.startsWith("stored:") ? "" : form.taxNumber} onChange={e => setField("taxNumber", e.target.value)} placeholder={taxDisplay || "VAT / GST / Tax ID (for invoicing)"} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono" autoComplete="off" />
            <p className="text-[10px] text-muted-foreground mt-1">Required for B2B invoicing in EU/UK. Your tax number is encrypted in transit. Never logged in plaintext.</p></div>
        </div>
      </section>

      {/* Interview Preferences */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Interview Preferences</h2>
        <div className="grid grid-cols-2 gap-4">
          {[
            { k: "targetIndustry" as const, l: "Target Industry", o: ["Investment Banking", "Private Equity", "Hedge Funds", "Asset Management", "Corporate Finance"] },
            { k: "targetLevel" as const, l: "Target Level", o: ["Analyst", "Associate", "VP"] },
            { k: "language" as const, l: "Language", o: ["English"] },
            { k: "difficulty" as const, l: "Default Difficulty", o: ["Analyst", "Associate", "VP"] },
          ].map(f => (
            <div key={f.k}><label className="text-xs text-muted-foreground block mb-1">{f.l}</label><select value={form.preferences[f.k]} onChange={e => setPref(f.k, e.target.value)} className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-white">{f.o.map(o => <option key={o}>{o}</option>)}</select></div>
          ))}
        </div>
      </section>

      {/* Notifications */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Notifications</h2>
        <p className="text-xs text-muted-foreground">
          Each toggle controls whether real emails are sent to <strong>{form.email || "your email"}</strong>.
          {!isEmailConfigured() && <span className="text-amber-600 block mt-1">⚠️ SendGrid not configured — notifications are saved but emails won&apos;t send until a valid SENDGRID_API_KEY is set.</span>}
        </p>
        {[
          { k: "interviewReminders" as const, l: "Interview Reminders", d: "Get notified 1 hour before scheduled interviews" },
          { k: "campusAlerts" as const, l: "Job Board Alerts", d: "Daily updates on new job postings" },
          { k: "productUpdates" as const, l: "Product Updates", d: "New features and improvements" },
          { k: "marketing" as const, l: "Marketing Emails", d: "Promotional offers and discounts" },
        ].map(n => (
          <div key={n.k} className="flex items-center justify-between py-2">
            <div><div className="text-sm font-medium">{n.l}</div><div className="text-xs text-muted-foreground">{n.d}</div></div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={form.notifications[n.k]} onChange={e => setNotify(n.k, e.target.checked)} className="sr-only peer" />
              <div className="w-9 h-5 bg-muted peer-checked:bg-primary rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
            </label>
          </div>
        ))}
      </section>

      {/* Save/Cancel */}
      <div className="flex items-center gap-3">
        <button onClick={handleSave} disabled={!dirty} className={cn("bg-gradient-brand text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 transition-all disabled:opacity-50", saved && "bg-green-500")}>{saved ? "✓ Saved" : "Save Changes"}</button>
        <button onClick={handleCancel} disabled={!dirty} className="text-sm text-muted-foreground hover:text-foreground disabled:opacity-30">Cancel</button>
      </div>

      {/* Change Password */}
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Change Password</h2>
        <p className="text-xs text-muted-foreground">Your password must be at least 8 characters with letters and numbers. A confirmation email will be sent after a successful change.</p>
        {!user || user.isGuest ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">Password change requires a real account. You are currently in guest mode.<br /><a href="/auth/login" className="text-primary font-medium hover:underline">Sign in</a> to manage your password.</div>
        ) : (
          <div className="space-y-3 max-w-sm">
            <div><label className="text-xs text-muted-foreground block mb-1">Current Password</label><input type="password" value={pwCurrent} onChange={e => { setPwCurrent(e.target.value); setPwError(""); }} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" autoComplete="current-password" /></div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">New Password</label>
              <input type="password" value={pwNew} onChange={e => { setPwNew(e.target.value); setPwError(""); }} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" autoComplete="new-password" />
              {pwNew && (<div className="flex items-center gap-2 mt-1"><div className="flex-1 h-1 bg-muted rounded-full overflow-hidden"><div className={cn("h-full rounded-full transition-all", pwStrength.score <= 2 ? "w-1/3 bg-red-500" : pwStrength.score <= 4 ? "w-2/3 bg-amber-500" : "w-full bg-green-500")} /></div><span className={cn("text-[10px] font-medium", pwStrength.color)}>{pwStrength.label}</span></div>)}
            </div>
            <div><label className="text-xs text-muted-foreground block mb-1">Confirm New Password</label><input type="password" value={pwConfirm} onChange={e => { setPwConfirm(e.target.value); setPwError(""); }} className={cn("w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20", pwMismatch ? "border-red-300 ring-1 ring-red-200" : "border-border")} autoComplete="new-password" />{pwMismatch && <p className="text-[10px] text-red-500 mt-0.5">Passwords do not match</p>}</div>
            {pwError && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{pwError}</div>}
            {pwSuccess && <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">{pwSuccess}</div>}
            <button onClick={handlePasswordChange} disabled={pwChanging || !pwCurrent || !pwNew || !pwConfirm} className="bg-gradient-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all">{pwChanging ? "Updating…" : "Change Password"}</button>
          </div>
        )}
      </section>

      {/* Danger Zone */}
      <section className="border border-red-200 bg-red-50/30 rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold text-red-600">Danger Zone</h2>
        <p className="text-sm text-muted-foreground">Permanently delete your account and all data. This cannot be undone.</p>
        {!showDeleteConfirm ? (
          <button onClick={() => setShowDeleteConfirm(true)} className="border border-red-300 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50">Request Account Deletion</button>
        ) : (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-red-700">Are you sure you want to delete your account?</p>
            <p className="text-xs text-red-600">Your account will be deactivated immediately. You can recover it by signing in within 30 days. After 30 days, permanent deletion occurs. Billing records will be retained per legal requirements.</p>
            <div>
              <label className="text-xs font-medium text-red-700 block mb-1">Type DELETE to confirm:</label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full max-w-[200px] border border-red-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-300"
                autoComplete="off"
              />
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleDelete} disabled={deleteConfirmText !== "DELETE" || deleting} className="bg-red-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
                {deleting ? "Deleting…" : "Yes, Delete My Account"}
              </button>
              <button onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(""); }} disabled={deleting} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                No, Keep My Account
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import { cn, passwordStrength } from "@/lib/utils";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { Loader2Icon } from "lucide-react";

export default function SecuritySettingsPage() {
  const { user } = useFirebaseAuth();
  const isGuest = user?.isGuest;

  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwChanging, setPwChanging] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleteConfirmText !== "DELETE") return;
    setDeleting(true);
    try {
      let idToken = "";
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      try { const { firebase } = await import("@/lib/firebase"); const fbAuth = (firebase as any).auth; if (fbAuth?.currentUser) { idToken = await fbAuth.currentUser.getIdToken(); } } catch {}
      const res = await fetch("/api/users/delete", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${idToken}` } });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Deletion failed");
      localStorage.setItem("ib_account_deletion", JSON.stringify({ deletedAt: data.deactivatedAt, gracePeriodEnds: data.gracePeriodEnds, status: "pending_deletion" }));
      // Confirmation email is sent server-side by /api/users/delete (guaranteed to fire).
      localStorage.removeItem("gank_user"); localStorage.removeItem("ib_user_settings");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      try { const { firebase, ensureFirebase } = await import("@/lib/firebase"); await ensureFirebase(); if ((firebase as any).modules?.signOut && (firebase as any).auth) await (firebase as any).modules.signOut((firebase as any).auth); } catch {}
      window.location.href = "/auth/login?deleted=true";
    } catch (e: unknown) { alert("Failed: " + ((e instanceof Error ? e.message : "") || "Please try again.")); setDeleting(false); }
  };

  const pwStrength = pwNew ? passwordStrength(pwNew) : null;
  const pwMismatch = pwConfirm && pwNew !== pwConfirm;

  const handlePasswordChange = async () => {
    setPwError(""); setPwSuccess("");
    if (!pwCurrent) { setPwError("Current password is required"); return; }
    if (!pwNew) { setPwError("New password is required"); return; }
    if (pwNew.length < 8) { setPwError("Password must be at least 8 characters"); return; }
    if (!/[A-Za-z]/.test(pwNew) || !/[0-9]/.test(pwNew)) { setPwError("Password must contain letters and numbers"); return; }
    if (pwNew !== pwConfirm) { setPwError("New passwords do not match"); return; }
    if (pwCurrent === pwNew) { setPwError("New password must be different from current"); return; }
    setPwChanging(true);
    try {
      const { firebase, ensureFirebase } = await import("@/lib/firebase");
      await ensureFirebase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const authMod = await import("firebase/auth") as any;
      const { EmailAuthProvider, reauthenticateWithCredential, updatePassword } = authMod;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const currentUser = (firebase as any).auth?.currentUser;
      if (!currentUser) { setPwError("Not signed in. Please sign in again."); setPwChanging(false); return; }
      const credential = EmailAuthProvider.credential(user?.email || "", pwCurrent);
      try { await reauthenticateWithCredential(currentUser, credential); }
      catch { setPwError("Current password is incorrect"); setPwChanging(false); return; }
      await updatePassword(currentUser, pwNew);
      setPwSuccess("Password changed successfully.");
      setPwCurrent(""); setPwNew(""); setPwConfirm("");
    } catch (e) { setPwError(e instanceof Error ? e.message : "Password change failed"); }
    finally { setPwChanging(false); }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div><h1 className="text-2xl font-bold text-foreground">Security</h1><p className="text-sm text-muted-foreground mt-1">Manage your password and account security</p></div>

      {isGuest ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          Password management is only available for signed-in users. <a href="/auth/login" className="text-primary font-medium hover:underline">Sign in</a> to manage your password.
        </div>
      ) : (
        <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold">Change Password</h2>
          <p className="text-xs text-muted-foreground">Your password must be at least 8 characters with letters and numbers.</p>
          <div className="space-y-3 max-w-sm">
            <div><label className="text-xs text-muted-foreground block mb-1">Current Password</label><input type="password" value={pwCurrent} onChange={e => { setPwCurrent(e.target.value); setPwError(""); }} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" autoComplete="current-password" /></div>
            <div><label className="text-xs text-muted-foreground block mb-1">New Password</label><input type="password" value={pwNew} onChange={e => { setPwNew(e.target.value); setPwError(""); }} className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" autoComplete="new-password" />
              {pwNew && pwStrength && (<div className="flex items-center gap-2 mt-1"><div className="flex-1 h-1 bg-muted rounded-full overflow-hidden"><div className={cn("h-full rounded-full transition-all", pwStrength.score <= 2 ? "w-1/3 bg-red-500" : pwStrength.score <= 4 ? "w-2/3 bg-amber-500" : "w-full bg-green-500")} /></div><span className={cn("text-[10px] font-medium", pwStrength.color)}>{pwStrength.label}</span></div>)}
            </div>
            <div><label className="text-xs text-muted-foreground block mb-1">Confirm New Password</label><input type="password" value={pwConfirm} onChange={e => { setPwConfirm(e.target.value); setPwError(""); }} className={cn("w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20", pwMismatch ? "border-red-300" : "border-border")} autoComplete="new-password" />{pwMismatch && <p className="text-[10px] text-red-500 mt-0.5">Passwords do not match</p>}</div>
            {pwError && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{pwError}</div>}
            {pwSuccess && <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">{pwSuccess}</div>}
            <button onClick={handlePasswordChange} disabled={pwChanging || !pwCurrent || !pwNew || !pwConfirm} className="bg-gradient-brand text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-all flex items-center gap-2">{pwChanging && <Loader2Icon size={14} className="animate-spin" />}{pwChanging ? "Updating…" : "Change Password"}</button>
          </div>
        </section>
      )}

      <section className="border border-red-200 bg-red-50/30 rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold text-red-600">Danger Zone</h2>
        <p className="text-sm text-muted-foreground">Once you delete your account, there is no going back. Please be certain.</p>
        {!showDeleteConfirm ? (
          <button onClick={() => setShowDeleteConfirm(true)} className="border border-red-300 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50">Delete Account</button>
        ) : (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold text-red-700">Are you sure you want to delete your account?</p>
            <p className="text-xs text-red-600">Your account will be deactivated immediately. You can recover it by signing in within 30 days. After 30 days, permanent deletion occurs.</p>
            <div>
              <label className="text-xs font-medium text-red-700 block mb-1">Type DELETE to confirm:</label>
              <input type="text" value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" className="w-full max-w-[200px] border border-red-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-red-300" autoComplete="off" />
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleDelete} disabled={deleteConfirmText !== "DELETE" || deleting} className="bg-red-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all">{deleting ? "Deleting…" : "Yes, Delete My Account"}</button>
              <button onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(""); }} disabled={deleting} className="text-sm text-muted-foreground hover:text-foreground transition-colors">No, Keep My Account</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

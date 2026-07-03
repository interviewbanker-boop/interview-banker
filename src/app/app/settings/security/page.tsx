"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export default function SecuritySettingsPage() {
  const [saved, setSaved] = useState(false);
  return (
    <div className="max-w-2xl space-y-8">
      <div><h1 className="text-2xl font-bold text-foreground">Security</h1><p className="text-sm text-muted-foreground mt-1">Manage your password and account security</p></div>
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Change Password</h2>
        {["Current Password","New Password","Confirm New Password"].map(l=><div key={l}><label className="text-xs text-muted-foreground block mb-1">{l}</label><input type="password" className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Enter password"/></div>)}
        <button onClick={()=>{setSaved(true);setTimeout(()=>setSaved(false),2000)}} className={cn("bg-gradient-brand text-white px-5 py-2 rounded-lg text-sm font-medium hover:opacity-90",saved&&"bg-green-500")}>{saved?"Updated":"Update Password"}</button>
      </section>
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Two-Factor Authentication (2FA)</h2>
        <p className="text-sm text-muted-foreground">Add an extra layer of security. When enabled, you'll need a verification code to sign in.</p>
        <div className="flex items-center justify-between"><span className="text-sm">Two-Factor Authentication</span><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" className="sr-only peer"/><div className="w-9 h-5 bg-muted peer-checked:bg-primary rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all"/></label></div>
      </section>
      <section className="bg-white border border-border rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold">Active Sessions</h2>
        <div className="space-y-2">
          {[{device:"Chrome · Windows",location:"New York, USA",current:true},{device:"Safari · iPhone",location:"New York, USA",current:false}].map(s=><div key={s.device} className="flex items-center justify-between py-2 border-b border-border last:border-0"><div><div className="text-sm font-medium">{s.device} {s.current&&<span className="text-[10px] bg-green-50 text-green-600 px-1.5 py-0.5 rounded-full ml-1">Current</span>}</div><div className="text-xs text-muted-foreground">{s.location}</div></div>{!s.current&&<button className="text-xs text-red-500 hover:underline">Log Out</button>}</div>)}
        </div>
      </section>
      <section className="border border-red-200 bg-red-50/30 rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold text-red-600">Danger Zone</h2>
        <p className="text-sm text-muted-foreground">Once you delete your account, there is no going back. Please be certain.</p>
        <button className="border border-red-300 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-50">Delete Account</button>
      </section>
    </div>
  );
}

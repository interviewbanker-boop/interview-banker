"use client";

import { useState, useEffect, useCallback } from "react";
import { BellIcon, XIcon } from "lucide-react";
import { loadSettings, type UserSettings } from "@/lib/plans";
import { sendJobAlertEmail, sendInterviewReminderEmail, sendProductUpdateEmail, sendMarketingEmail } from "@/lib/emailService";
import { useAuth } from "@/lib/useAuth";

interface Notification {
  id: string;
  type: "interview_reminder" | "job_alert" | "product_update" | "marketing";
  title: string;
  message: string;
  time: string;
  read: boolean;
  actionUrl?: string;
}

export default function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  // Load settings and notifications lazily from localStorage
  const [settings] = useState<UserSettings | null>(() => {
    try { return loadSettings(); } catch { return null; }
  });
  const [notifications, setNotifs] = useState<Notification[]>(() => {
    try {
      const raw = localStorage.getItem("ib_notifications");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });

  const persist = useCallback((n: Notification[]) => {
    setNotifs(n);
    localStorage.setItem("ib_notifications", JSON.stringify(n.slice(0, 50)));
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    persist(notifications.map(n => ({ ...n, read: true })));
  };

  const dismiss = (id: string) => {
    persist(notifications.filter(n => n.id !== id));
  };

  // Generate demo notifications based on user's settings toggles
  const generateDemoNotifications = useCallback(() => {
    if (!settings || !user || user.isGuest) return;
    const newNotifs: Notification[] = [];
    const now = new Date();

    if (settings.notifications.interviewReminders) {
      newNotifs.push({
        id: "demo-int-" + Date.now(),
        type: "interview_reminder",
        title: "Interview Reminder",
        message: "Your Goldman Sachs practice interview is scheduled. Ready to ace those technical questions?",
        time: now.toISOString(),
        read: false,
        actionUrl: "/app/ai-assistant",
      });
    }
    if (settings.notifications.campusAlerts) {
      newNotifs.push({
        id: "demo-job-" + Date.now(),
        type: "job_alert",
        title: "New Job Alert",
        message: "3 new Investment Banking Analyst positions posted in New York. Check them out on the Job Board.",
        time: now.toISOString(),
        read: false,
        actionUrl: "/campus",
      });
    }
    if (settings.notifications.productUpdates) {
      newNotifs.push({
        id: "demo-prod-" + Date.now(),
        type: "product_update",
        title: "New Feature",
        message: "Live Coach now supports real-time AI hints during interview practice. Try it out!",
        time: now.toISOString(),
        read: false,
        actionUrl: "/app/ai-assistant",
      });
    }
    if (settings.notifications.marketing) {
      newNotifs.push({
        id: "demo-mark-" + Date.now(),
        type: "marketing",
        title: "Special Offer",
        message: "Upgrade to Pro this week and get 20% off your first year. Use code IBANK20 at checkout.",
        time: now.toISOString(),
        read: false,
        actionUrl: "/app/subscription",
      });
    }

    if (newNotifs.length > 0) {
      persist([...newNotifs, ...notifications]);

      // Also trigger real email sends for each notification type (fire-and-forget)
      const email = user.email || settings.email;
      const name = settings.firstName || user.name || "Candidate";
      if (email && email.includes("@")) {
        if (settings.notifications.interviewReminders) {
          sendInterviewReminderEmail(email, name, { company: "Goldman Sachs", role: "IBD Analyst", date: "Tomorrow" });
        }
        if (settings.notifications.campusAlerts) {
          sendJobAlertEmail(email, name, 3, "New York");
        }
        if (settings.notifications.productUpdates) {
          sendProductUpdateEmail(email, name, "Live Coach now supports real-time AI hints.");
        }
        if (settings.notifications.marketing) {
          sendMarketingEmail(email, name, "Special Offer", "Upgrade to Pro this week and get 20% off.");
        }
      }
    }
  }, [settings, user, notifications, persist]);

  // Generate demo notifications on first load (deferred to avoid set-state-in-effect)
  useEffect(() => {
    const hasGenerated = localStorage.getItem("ib_notifs_generated");
    if (!hasGenerated && settings && user && !user.isGuest) {
      localStorage.setItem("ib_notifs_generated", "true");
      const timer = setTimeout(() => generateDemoNotifications(), 100);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Don't render for guests
  if (!user || user.isGuest) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-1.5 rounded-lg hover:bg-muted transition-colors"
        aria-label="Notifications"
      >
        <BellIcon size={18} className="text-muted-foreground" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

          {/* Popup */}
          <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-border rounded-xl shadow-xl z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <h3 className="font-semibold text-sm">Notifications</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-[10px] text-primary font-medium hover:underline"
                  >
                    Mark all read
                  </button>
                )}
                <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                  <XIcon size={14} />
                </button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                  <p>No notifications yet.</p>
                  <p className="mt-1">Enable notification toggles in Settings to receive alerts here and by email.</p>
                  <a href="/app/settings/general" className="text-primary hover:underline mt-2 inline-block">Open Settings →</a>
                </div>
              ) : (
                notifications.map(n => (
                  <div
                    key={n.id}
                    className={`px-4 py-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer ${!n.read ? "bg-blue-50/30" : ""}`}
                    onClick={() => {
                      persist(notifications.map(x => x.id === n.id ? { ...x, read: true } : x));
                      if (n.actionUrl) window.location.href = n.actionUrl;
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />}
                          <span className="text-xs font-semibold">{n.title}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{n.message}</p>
                        <span className="text-[9px] text-muted-foreground mt-1 block">
                          {new Date(n.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                        className="text-muted-foreground/40 hover:text-red-400 shrink-0"
                      >
                        <XIcon size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

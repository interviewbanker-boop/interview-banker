"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/useAuth";
import { MenuIcon, XIcon, ChevronDownIcon } from "@/components/icons";
import AdSlot from "@/components/AdSlot";

const sidebarNav = [
  {
    group: "Core",
    items: [
      { label: "Dashboard", href: "/app", icon: "dashboard" },
      { label: "AI Assistant", href: "/app/ai-assistant", icon: "sparkles" },
      { label: "Mock Interview", href: "/app/mock-interview", icon: "mic" },
      { label: "Interview Hub", href: "/app/interviews", icon: "file" },
    ],
  },
  {
    group: "Career",
    items: [
      { label: "Interviews", href: "/app/interviews", icon: "list" },
      { label: "Exams", href: "/app/exams", icon: "code" },
      { label: "Applications", href: "/app/recruitment-progress", icon: "progress" },
    ],
  },
  {
    group: "Resources",
    items: [
      { label: "Question Bank", href: "/app/resources?tab=question-bank", icon: "book" },
      { label: "Study Materials", href: "/app/resources?tab=resources", icon: "folder" },
      { label: "Community", href: "/app/resources?tab=community", icon: "chat" },
      { label: "Job Board", href: "/app/resources?tab=jobs", icon: "calendar" },
      { label: "Finance Quiz", href: "/app/self-test", icon: "tool" },
    ],
  },
  {
    group: "Account",
    items: [
      { label: "Subscription", href: "/app/subscription", icon: "star" },
      { label: "Settings", href: "/app/settings/general", icon: "settings" },
    ],
  },
];

function SidebarIcon({ icon, size = 18 }: { icon: string; size?: number }) {
  const icons: Record<string, string> = {
    dashboard: "📊", sparkles: "✨", mic: "🎤", file: "📄",
    book: "📚", list: "📋", code: "💻", progress: "📈",
    folder: "📁", calendar: "📅", tool: "🔧", star: "⭐", settings: "⚙️",
    chat: "💬",
  };
  return <span style={{ fontSize: size }}>{icons[icon] || "•"}</span>;
}

/** Layout inner content — isolated in Suspense to prevent SSR bailout from usePathname() */
function AppLayoutInner({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(["Core", "Career", "Resources", "Account"]));
  const pathname = usePathname();

  const toggleGroup = (group: string) => {
    const next = new Set(expandedGroups);
    if (next.has(group)) { next.delete(group); } else { next.add(group); }
    setExpandedGroups(next);
  };

  const isActive = (href: string) => {
    if (href === "/app") return pathname === "/app";
    return pathname.startsWith(href.split("?")[0]);
  };

  return (
    <div className="min-h-screen bg-muted/30 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:sticky top-0 left-0 z-50 h-screen w-60 bg-white border-r border-border flex flex-col shrink-0 transition-transform lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-border shrink-0">
          <Link href="/app" className="flex items-center gap-2" onClick={() => setSidebarOpen(false)}>
            <img src="/logo-icon.png" alt="IB" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-sm">InterviewBanker</span>
          </Link>
          <button className="lg:hidden ml-auto p-1" onClick={() => setSidebarOpen(false)}>
            <XIcon size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {sidebarNav.map((section) => (
            <div key={section.group}>
              <button
                onClick={() => toggleGroup(section.group)}
                className="flex items-center justify-between w-full text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2 hover:text-foreground transition-colors"
              >
                {section.group}
                <ChevronDownIcon size={12} className={cn("transition-transform", expandedGroups.has(section.group) || "rotate-[-90deg]")} />
              </button>
              {expandedGroups.has(section.group) && (
                <ul className="space-y-0.5">
                  {section.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                          isActive(item.href)
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-muted-foreground hover:bg-accent hover:text-foreground"
                        )}
                      >
                        <SidebarIcon icon={item.icon} />
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </nav>

        {/* User footer */}
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary">
              {(user?.name || "U")[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium truncate">{user?.name || "User"}</span>
                {user?.isGuest && (
                  <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                    Guest
                  </span>
                )}
                {user?.isPremium && (
                  <span className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium shrink-0">
                    Pro
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top header */}
        <header className="h-16 bg-white border-b border-border flex items-center gap-4 px-6 shrink-0">
          <button className="lg:hidden p-1" onClick={() => setSidebarOpen(true)}>
            <MenuIcon size={20} />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <span className="text-xs bg-muted text-muted-foreground px-3 py-1.5 rounded-full font-medium">
              {user?.isPremium ? "Pro" : user?.isGuest ? "Guest" : "Free"}
            </span>
            <Link href="/app/settings/general" className="text-sm text-muted-foreground hover:text-foreground">
              Settings
            </Link>
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
              Home
            </Link>
          </div>
        </header>

        {/* Page content + ad slot */}
        <main className="flex-1 p-6 flex gap-0">
          <div className="flex-1 min-w-0">
            {children}
          </div>
          <AdSlot />
        </main>
      </div>
    </div>
  );
}

/** SSR-safe layout — wraps inner content that uses usePathname() in Suspense */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading…</div>
      </div>
    }>
      <AppLayoutInner>{children}</AppLayoutInner>
    </Suspense>
  );
}

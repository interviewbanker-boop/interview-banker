"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/useAuth";
import { ChevronDownIcon, MenuIcon, XIcon, SparklesIcon } from "@/components/icons";
import type { NavItem } from "@/types";

interface HeaderProps { navItems: NavItem[]; }

export default function Header({ navItems }: HeaderProps) {
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={cn("fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow,border-color,backdrop-filter] duration-300", scrolled ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-border" : "bg-transparent")}>
      <div className="container-page flex items-center justify-between h-16">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <img src="/logo-icon.png" alt="InterviewBanker" className="w-8 h-8 rounded-lg" />
          <span className="font-semibold text-lg text-foreground hidden sm:block">InterviewBanker</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => (
            <div key={item.label} className="relative" onMouseEnter={() => item.children && setOpenDropdown(item.label)} onMouseLeave={() => setOpenDropdown(null)}>
              {item.href ? (
                <Link href={item.href} className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent transition-colors">{item.label}</Link>
              ) : (
                <button className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-accent transition-colors flex items-center gap-1" onClick={() => setOpenDropdown(openDropdown === item.label ? null : item.label)}>
                  {item.label}<ChevronDownIcon size={14} className={cn("transition-transform", openDropdown === item.label && "rotate-180")} />
                </button>
              )}
              {item.children && openDropdown === item.label && (
                <div className="absolute top-full left-0 mt-1 w-56 bg-popover border border-border rounded-xl shadow-lg p-1 animate-fade-in">
                  {item.children.map((child) => (
                    <Link key={child.label} href={child.href} className="block px-3 py-2.5 rounded-lg text-sm hover:bg-accent transition-colors">
                      <div className="font-medium text-foreground">{child.label}</div>
                      {child.description && <div className="text-xs text-muted-foreground mt-0.5">{child.description}</div>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user?.isGuest ? (
            <>
              <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">Guest</span>
              <Link href="/auth/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign In</Link>
              <Link href="/auth/login" className="inline-flex items-center gap-1.5 text-sm bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"><SparklesIcon size={14} />Get 1 Day Free</Link>
            </>
          ) : user ? (
            <>
              <Link href="/app" className="text-sm text-muted-foreground hover:text-foreground transition-colors">{user.name}</Link>
              <button onClick={logout} className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign Out</button>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sign In</Link>
              <Link href="/auth/login" className="inline-flex items-center gap-1.5 text-sm bg-gradient-brand text-white px-4 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"><SparklesIcon size={14} />Get 1 Day Free</Link>
            </>
          )}
        </div>

        <button className="lg:hidden p-2 text-foreground" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle menu">
          {mobileOpen ? <XIcon size={24} /> : <MenuIcon size={24} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-border animate-fade-in">
          <div className="container-page py-4 space-y-1">
            {navItems.map((item) => (
              <div key={item.label}>
                {item.href ? (
                  <Link href={item.href} className="block px-3 py-2.5 text-sm font-medium rounded-lg hover:bg-accent" onClick={() => setMobileOpen(false)}>{item.label}</Link>
                ) : (
                  <>
                    <div className="px-3 py-2 text-sm font-medium text-muted-foreground">{item.label}</div>
                    {item.children?.map((child) => (
                      <Link key={child.label} href={child.href} className="block pl-6 pr-3 py-2 text-sm rounded-lg hover:bg-accent" onClick={() => setMobileOpen(false)}>{child.label}</Link>
                    ))}
                  </>
                )}
              </div>
            ))}
            <div className="pt-3 flex gap-2">
              {user?.isGuest ? (
                <Link href="/auth/login" className="flex-1 text-center text-sm bg-gradient-brand text-white rounded-lg py-2.5 font-medium" onClick={() => setMobileOpen(false)}>Get 1 Day Free</Link>
              ) : (
                <>
                  <Link href="/app" className="flex-1 text-center text-sm border border-border rounded-lg py-2.5 hover:bg-accent transition-colors" onClick={() => setMobileOpen(false)}>Open App</Link>
                  {user && <button onClick={() => { logout(); setMobileOpen(false); }} className="flex-1 text-center text-sm border border-border rounded-lg py-2.5 hover:bg-accent transition-colors">Sign Out</button>}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

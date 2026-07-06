"use client";

// ============================================================
// InterviewBanker — ContentProtection
//
// ⚠️  IMPORTANT: This is a UX NUISANCE LAYER ONLY.
// It disables right-click and text selection on gated content
// pages to deter casual copy-pasting by a human user.
//
// This does NOT protect against:
//   - View Source / DevTools
//   - Disabling JavaScript
//   - Direct API calls (the real protection is server-side auth + rate limiting)
//   - Screenshots / OCR
//   - Any automated scraper
//
// The real security layers are:
//   1. Server-side Firebase auth token verification on every content API
//   2. Per-IP + per-user rate limiting
//   3. Bot/automation detection
//   4. Content watermarking for leak tracing
//
// This component is a low-effort, low-value deterrent. Do not
// invest significant time enhancing it — invest in server-side
// protections instead.
// ============================================================

import { useEffect, useRef, type ReactNode } from "react";

interface ContentProtectionProps {
  children: ReactNode;
  /** If true, also disable text selection (default: true) */
  disableSelection?: boolean;
  /** If true, also disable right-click (default: true) */
  disableContextMenu?: boolean;
}

export default function ContentProtection({
  children,
  disableSelection = true,
  disableContextMenu = true,
}: ContentProtectionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function handleContextMenu(e: Event) {
      if (disableContextMenu) e.preventDefault();
    }

    function handleSelectStart(e: Event) {
      if (disableSelection) e.preventDefault();
    }

    // Also prevent drag (triggers copy-drag in some browsers)
    function handleDragStart(e: Event) {
      if (disableSelection) e.preventDefault();
    }

    el.addEventListener("contextmenu", handleContextMenu);
    el.addEventListener("selectstart", handleSelectStart);
    el.addEventListener("dragstart", handleDragStart);

    return () => {
      el.removeEventListener("contextmenu", handleContextMenu);
      el.removeEventListener("selectstart", handleSelectStart);
      el.removeEventListener("dragstart", handleDragStart);
    };
  }, [disableSelection, disableContextMenu]);

  return (
    <div
      ref={containerRef}
      style={
        disableSelection
          ? { userSelect: "none", WebkitUserSelect: "none" as React.CSSProperties["WebkitUserSelect"] }
          : undefined
      }
    >
      {children}
    </div>
  );
}

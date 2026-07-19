"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFirebaseAuth } from "@/lib/firebase-auth";
import { MODULES_BY_ID, LESSONS_BY_ID } from "@/lib/courseManifest";

// ── Types ────────────────────────────────────────────────────

interface CourseViewerProps {
  moduleId: string;
  lessonId: string;
}

// ── Helpers ──────────────────────────────────────────────────

function slideFileName(num: number): string {
  const padded = num < 10 ? `0${num}` : `${num}`;
  return `slide-${padded}.png`;
}

/** Alternate naming used by a few decks: slide_1.png (underscore, no zero-pad) */
function altSlideFileName(num: number): string {
  return `slide_${num}.png`;
}

function buildSlideUrl(moduleId: string, lessonId: string, num: number, useAltFormat = false): string {
  const file = useAltFormat ? altSlideFileName(num) : slideFileName(num);
  return `/api/courses/${encodeURIComponent(moduleId)}/${encodeURIComponent(lessonId)}/slides/${file}`;
}

// ── Component ────────────────────────────────────────────────

export default function CourseViewer({ moduleId, lessonId }: CourseViewerProps) {
  const { getIdToken } = useFirebaseAuth();
  const router = useRouter();

  const [currentSlide, setCurrentSlide] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  // ── Blob URL cache: slide number → object URL ──────────────
  const blobCacheRef = useRef<Map<number, string>>(new Map());
  // Track which slides are being fetched (prevent duplicate requests)
  const fetchingRef = useRef<Set<number>>(new Set());
  // The currently displayed blob URL (so React re-renders when it changes)
  const [currentBlobUrl, setCurrentBlobUrl] = useState<string>("");

  // ── Look up lesson metadata from manifest ──────────────────
  const lesson = LESSONS_BY_ID.get(lessonId);
  const mod = MODULES_BY_ID.get(moduleId);
  const totalSlides = lesson?.totalSlides ?? 0;

  // ── Get auth token on mount ────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function getToken() {
      try {
        const token = await getIdToken();
        if (!cancelled && token) {
          setAuthToken(token);
        } else if (!cancelled) {
          setError("You must be signed in to view course content.");
        }
      } catch {
        if (!cancelled) setError("Authentication failed. Please sign in again.");
      }
    }
    getToken();
    return () => { cancelled = true; };
  }, [getIdToken]);

  // ── Clean up blob URLs on unmount ──────────────────────────
  useEffect(() => {
    const cache = blobCacheRef.current;
    return () => {
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  // ── Fetch a single slide image with auth ───────────────────
  const fetchSlide = useCallback(
    async (num: number): Promise<string | null> => {
      if (!authToken || num < 1 || num > totalSlides) return null;

      // Check cache first
      const cached = blobCacheRef.current.get(num);
      if (cached) return cached;

      // Prevent concurrent fetches for the same slide
      if (fetchingRef.current.has(num)) return null;
      fetchingRef.current.add(num);

      // Try primary format first, then alternate
      for (const useAlt of [false, true]) {
        const url = buildSlideUrl(moduleId, lessonId, num, useAlt);
        try {
          const res = await fetch(url, {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          if (!res.ok) continue; // 404 → try alt format; 401 → auth issue

          const blob = await res.blob();
          if (blob.size === 0) continue;

          const blobUrl = URL.createObjectURL(blob);
          blobCacheRef.current.set(num, blobUrl);
          fetchingRef.current.delete(num);
          return blobUrl;
        } catch {
          // Network error → try alt format
          continue;
        }
      }

      fetchingRef.current.delete(num);
      return null;
    },
    [authToken, totalSlides, moduleId, lessonId]
  );

  // ── Navigate to a slide and display it ─────────────────────
  const goToSlide = useCallback(
    async (num: number) => {
      if (num < 1 || num > totalSlides) return;
      setCurrentSlide(num);

      const blobUrl = await fetchSlide(num);
      if (blobUrl) {
        setCurrentBlobUrl(blobUrl);
      }
      setIsLoading(false);

      // Trigger preload of neighbors in background
      [num - 1, num + 1].forEach((n) => {
        if (n >= 1 && n <= totalSlides) {
          fetchSlide(n);
        }
      });
    },
    [totalSlides, fetchSlide]
  );

  // ── Initial load when auth token arrives ───────────────────
  // This effect initializes an external system (blob cache via fetch).
  // The ref gate prevents cascading renders. The setState calls inside
  // goToSlide are the intended synchronization with the blob cache.
  const didInitRef = useRef(false);
  useEffect(() => {
    if (authToken && totalSlides > 0 && !didInitRef.current) {
      didInitRef.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot initialization of blob cache, guarded by ref
      goToSlide(1);
    }
  }, [authToken, totalSlides, goToSlide]);

  // ── Keyboard navigation + protection ───────────────────────
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey;

      // Block dangerous shortcuts
      if (
        ctrl &&
        (e.key === "s" || e.key === "S" ||
         e.key === "p" || e.key === "P" ||
         e.key === "u" || e.key === "U" ||
         e.key === "c" || e.key === "C" ||
         e.key === "a" || e.key === "A")
      ) {
        e.preventDefault();
        return;
      }
      if (e.key === "F12" || e.keyCode === 123) {
        e.preventDefault();
        return;
      }
      if (
        ctrl && e.shiftKey &&
        (e.key === "I" || e.key === "i" ||
         e.key === "J" || e.key === "j" ||
         e.key === "C" || e.key === "c")
      ) {
        e.preventDefault();
        return;
      }

      // Navigation
      if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        goToSlide(currentSlide - 1);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        goToSlide(currentSlide + 1);
      }
      if (e.key === "Home") { e.preventDefault(); goToSlide(1); }
      if (e.key === "End") { e.preventDefault(); goToSlide(totalSlides); }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentSlide, totalSlides, goToSlide]);

  // ── Context menu blocking ──────────────────────────────────
  useEffect(() => {
    function blockContext(e: MouseEvent) { e.preventDefault(); }
    document.addEventListener("contextmenu", blockContext);
    return () => document.removeEventListener("contextmenu", blockContext);
  }, []);

  // ── Touch/swipe support ────────────────────────────────────
  const touchStartX = useRef(0);
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);
  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (Math.abs(dx) > 40) {
        goToSlide(dx < 0 ? currentSlide + 1 : currentSlide - 1);
      }
    },
    [currentSlide, goToSlide]
  );

  // ── Find adjacent lessons for inter-lesson navigation ──────
  const moduleLessons = mod?.lessons ?? [];
  const currentLessonIndex = moduleLessons.findIndex((l) => l.lessonId === lessonId);
  const prevLesson = currentLessonIndex > 0 ? moduleLessons[currentLessonIndex - 1] : null;
  const nextLesson = currentLessonIndex < moduleLessons.length - 1 ? moduleLessons[currentLessonIndex + 1] : null;

  // ── Error state ────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="text-red-500 text-lg font-medium">{error}</div>
        <Link href="/auth/login" className="text-primary hover:underline text-sm">
          Sign In
        </Link>
      </div>
    );
  }

  // ── Not found ──────────────────────────────────────────────
  if (!lesson) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="text-muted-foreground text-lg">Lesson not found</div>
        <Link href="/app/resources?tab=resources" className="text-primary hover:underline text-sm">
          Back to Resources
        </Link>
      </div>
    );
  }

  // ── Main render ────────────────────────────────────────────
  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] bg-[#0d0d0d] rounded-xl overflow-hidden border border-border">
      {/* ── Header bar ─────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-2.5 bg-[#1a1a1a] border-b border-[#2a2a2a] shrink-0">
        <Link
          href="/app/resources?tab=resources"
          className="text-xs text-[#888] hover:text-white transition-colors shrink-0"
        >
          &larr; Resources
        </Link>
        <span className="text-[#444] shrink-0">/</span>
        <span className="text-xs text-[#aaa] truncate shrink-0 hidden sm:inline">{mod?.title ?? "Module"}</span>
        <span className="text-[#444] shrink-0 hidden sm:inline">/</span>

        {/* Lesson selector dropdown — shows all lessons in the current module */}
        <select
          value={lessonId}
          onChange={(e) => {
            const newLessonId = e.target.value;
            if (newLessonId !== lessonId) {
              router.push(`/app/resources/courses/${encodeURIComponent(moduleId)}/${encodeURIComponent(newLessonId)}`);
            }
          }}
          className="flex-1 min-w-0 bg-[#222] border border-[#3a3a3a] text-white text-xs rounded-md px-2 py-1.5 focus:outline-none focus:border-[#428DFF] hover:border-[#555] transition-colors cursor-pointer truncate appearance-none"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")`,
            backgroundRepeat: "no-repeat",
            backgroundPosition: "right 8px center",
            paddingRight: "28px",
          }}
          aria-label="Select a lesson"
        >
          {moduleLessons.map((l, i) => (
            <option key={l.lessonId} value={l.lessonId}>
              {i + 1}. {l.title} ({l.totalSlides} slides)
            </option>
          ))}
        </select>

        <span className="ml-auto text-[10px] text-[#666] shrink-0 tabular-nums">{totalSlides} slides</span>
      </div>

      {/* ── Slide area ─────────────────────────────────────── */}
      <div
        className="flex-1 relative flex items-center justify-center bg-[#0d0d0d] overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Loading spinner */}
        {isLoading && !currentBlobUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0d] z-30">
            <div className="w-9 h-9 border-[3px] border-[#2a2a2a] border-t-[#428DFF] rounded-full animate-spin" />
          </div>
        )}

        {/* Per-slide loading indicator (shown when switching to a not-yet-cached slide) */}
        {!isLoading && !currentBlobUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d0d] z-30">
            <div className="w-9 h-9 border-[3px] border-[#2a2a2a] border-t-[#428DFF] rounded-full animate-spin" />
          </div>
        )}

        {/* Slide image — native <img> required: slides are fetched via authenticated fetch() as blob URLs. next/image cannot add Authorization headers to image requests, so it cannot load auth-gated API endpoints. */}
        {currentBlobUrl && (
          <img
            src={currentBlobUrl}
            alt={`Slide ${currentSlide} of ${totalSlides}`}
            className="max-w-full max-h-full object-contain pointer-events-none select-none"
            draggable={false}
          />
        )}

        {/* Side click zones */}
        <button
          onClick={() => goToSlide(currentSlide - 1)}
          disabled={currentSlide <= 1}
          className="absolute left-0 top-0 bottom-0 w-[15%] opacity-0 hover:opacity-100 transition-opacity disabled:hidden flex items-center justify-start pl-4 z-20"
          aria-label="Previous slide"
        >
          <span className="text-white/40 text-4xl select-none">&lsaquo;</span>
        </button>
        <button
          onClick={() => goToSlide(currentSlide + 1)}
          disabled={currentSlide >= totalSlides}
          className="absolute right-0 top-0 bottom-0 w-[15%] opacity-0 hover:opacity-100 transition-opacity disabled:hidden flex items-center justify-end pr-4 z-20"
          aria-label="Next slide"
        >
          <span className="text-white/40 text-4xl select-none">&rsaquo;</span>
        </button>

        {/* Watermark */}
        <div className="absolute bottom-4 left-4 text-white/15 text-xs font-bold pointer-events-none select-none z-10">
          Interview Banker — Protected Content
        </div>
      </div>

      {/* ── Bottom nav bar ─────────────────────────────────── */}
      <div className="flex items-center justify-center gap-3 px-4 py-2.5 bg-[#1a1a1a] border-t border-[#2a2a2a] shrink-0">
        <button
          onClick={() => goToSlide(1)}
          disabled={currentSlide <= 1}
          className="bg-[#2a2a2a] border border-[#3a3a3a] text-[#e0e0e0] px-3 py-1.5 rounded-md text-xs font-medium hover:bg-[#383838] disabled:opacity-30 disabled:cursor-default transition-colors"
        >
          |&larr; First
        </button>
        <button
          onClick={() => goToSlide(currentSlide - 1)}
          disabled={currentSlide <= 1}
          className="bg-[#2a2a2a] border border-[#3a3a3a] text-[#e0e0e0] px-4 py-1.5 rounded-md text-xs font-medium hover:bg-[#383838] disabled:opacity-30 disabled:cursor-default transition-colors"
        >
          &larr; Prev
        </button>

        <span className="text-[#aaa] text-xs min-w-[80px] text-center tabular-nums">
          {currentSlide} / {totalSlides}
        </span>

        <button
          onClick={() => goToSlide(currentSlide + 1)}
          disabled={currentSlide >= totalSlides}
          className="bg-[#2a2a2a] border border-[#3a3a3a] text-[#e0e0e0] px-4 py-1.5 rounded-md text-xs font-medium hover:bg-[#383838] disabled:opacity-30 disabled:cursor-default transition-colors"
        >
          Next &rarr;
        </button>
        <button
          onClick={() => goToSlide(totalSlides)}
          disabled={currentSlide >= totalSlides}
          className="bg-[#2a2a2a] border border-[#3a3a3a] text-[#e0e0e0] px-3 py-1.5 rounded-md text-xs font-medium hover:bg-[#383838] disabled:opacity-30 disabled:cursor-default transition-colors"
        >
          Last &rarr;|
        </button>
      </div>

      {/* ── Inter-lesson nav ────────────────────────────────── */}
      {(prevLesson || nextLesson) && (
        <div className="flex items-center justify-between px-4 py-2 bg-[#141414] border-t border-[#222] shrink-0">
          {prevLesson ? (
            <Link
              href={`/app/resources/courses/${encodeURIComponent(moduleId)}/${encodeURIComponent(prevLesson.lessonId)}`}
              className="text-xs text-[#888] hover:text-white transition-colors"
            >
              &larr; {prevLesson.title}
            </Link>
          ) : (
            <span />
          )}
          {nextLesson ? (
            <Link
              href={`/app/resources/courses/${encodeURIComponent(moduleId)}/${encodeURIComponent(nextLesson.lessonId)}`}
              className="text-xs text-[#888] hover:text-white transition-colors"
            >
              {nextLesson.title} &rarr;
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </div>
  );
}

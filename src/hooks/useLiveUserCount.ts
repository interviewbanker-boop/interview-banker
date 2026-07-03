"use client";

import { useState, useEffect, useRef } from "react";

// Simulated/illustrative activity indicator — not wired to real session analytics.
// If real concurrent-session data becomes available from the backend, replace the
// interval logic below with a fetch() to that endpoint instead of the seeded walk.

export function useLiveUserCount() {
  const [count, setCount] = useState(0);
  const countRef = useRef(1275); // Start mid-range (~1275 of 51–2501)

  useEffect(() => {
    let mounted = true;

    function step() {
      // Move ±30-90 from current value, clamped 51–2501
      const delta = Math.floor(Math.random() * 61) + 30; // 30 to 90
      const direction = Math.random() > 0.5 ? 1 : -1;
      const next = Math.max(51, Math.min(2501, countRef.current + delta * direction));
      countRef.current = next;
      if (mounted) setCount(next);
    }

    // Initial value
    setCount(countRef.current);

    // Update every 2 minutes
    const interval = setInterval(step, 2 * 60 * 1000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  return { count };
}

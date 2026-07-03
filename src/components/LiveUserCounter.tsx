"use client";

import { useLiveUserCount } from "@/hooks/useLiveUserCount";

export default function LiveUserCounter() {
  const { count } = useLiveUserCount();
  // Hide during SSR to prevent hydration mismatch; show after mount
  if (count === 0) return <div className="inline-block text-center bg-white/80 backdrop-blur rounded-2xl px-8 py-5 border border-border shadow-sm"><div className="text-5xl font-bold text-foreground font-mono tabular-nums tracking-tight">—</div></div>;

  return (
    <div className="inline-block text-center bg-white/80 backdrop-blur rounded-2xl px-8 py-5 border border-border shadow-sm">
      <div className="flex items-center justify-center gap-2 mb-1">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
        </span>
        <span className="text-xs font-bold text-green-600 uppercase tracking-wider">Live</span>
      </div>
      <div className="text-5xl font-bold text-foreground font-mono tabular-nums tracking-tight">
        {count}
      </div>
      <div className="text-sm font-medium text-foreground mt-2">Active Users Right Now</div>
      <div className="text-xs text-muted-foreground mt-0.5">Preparing for Interviews</div>
    </div>
  );
}

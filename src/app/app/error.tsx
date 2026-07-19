"use client";

// App route error boundary — catches errors in /app/* pages.
// Prevents a single page crash from breaking the entire dashboard.

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error] Dashboard page error:", error.message, error.digest);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="text-5xl mb-4">⚠️</div>
      <h2 className="text-lg font-bold text-foreground mb-2">Something went wrong</h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-md">
        An error occurred on this page. You can try again or go back to the dashboard.
      </p>
      <div className="flex gap-3">
        <button
          onClick={() => reset()}
          className="bg-primary text-primary-foreground px-5 py-2 rounded-xl text-sm font-semibold hover:opacity-90"
        >
          Try Again
        </button>
        <a
          href="/app"
          className="border border-border px-5 py-2 rounded-xl text-sm font-medium hover:bg-accent"
        >
          Back to Dashboard
        </a>
      </div>
    </div>
  );
}

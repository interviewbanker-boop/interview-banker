"use client";

// Global error boundary — catches errors in the root layout.
// This is the last-resort fallback; without it, a layout error
// shows a blank white screen.

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error] Uncaught error:", error.message, error.stack);
  }, [error]);

  return (
    <html lang="en">
      <body className="h-full antialiased">
        <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold text-foreground mb-2">Something went wrong</h1>
          <p className="text-sm text-muted-foreground mb-6 max-w-md">
            An unexpected error occurred. Please try again.
          </p>
          <button
            onClick={() => reset()}
            className="bg-primary text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}

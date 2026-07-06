// ============================================================
// InterviewBanker — Server Startup Instrumentation
// Runs once when the Next.js server starts.
// ============================================================

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Dynamic import to keep this server-only
    const { logTLSConfig, applyDevTLSWorkaround } = await import("./lib/tls-setup");

    // Always log the TLS config so we know what's active
    logTLSConfig();

    // Apply dev-only fallback if needed
    applyDevTLSWorkaround();
  }
}

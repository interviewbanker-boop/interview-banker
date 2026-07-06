// ============================================================
// InterviewBanker — Dev-Only TLS Workaround
//
// ⚠️  DEVELOPMENT ONLY — NEVER ACTIVE IN PRODUCTION ⚠️
//
// In dev environments with corporate TLS-inspecting proxies
// (Zscaler, Netskope, Kaspersky, ESET, etc.), Node.js may
// reject legitimate HTTPS connections because it doesn't
// trust the intercepting root CA.
//
// This module applies process-level TLS relaxations gated
// STRICTLY behind NODE_ENV === "development". It is
// structurally impossible for this to activate in production
// because NODE_ENV is set to "production" there.
//
// The REAL fix is:
//   1. NODE_OPTIONS=--use-system-ca in the dev script
//   2. Or NODE_EXTRA_CA_CERTS pointing to the exported
//      corporate root CA certificate
//
// This module is a LAST-RESORT fallback, not a fix.
// ============================================================

/**
 * Apply dev-only TLS relaxations. Call once at app startup.
 * Logs a loud warning to the console so it's obvious when active.
 */
export function applyDevTLSWorkaround(): void {
  // GUARD: Only in development — structurally impossible in production
  if (process.env.NODE_ENV !== "development") {
    return;
  }

  // GUARD: Don't apply if NODE_OPTIONS already has --use-system-ca
  // (which is the proper fix — this is only the fallback)
  if (process.env.NODE_OPTIONS?.includes("--use-system-ca")) {
    console.log("[TLS] ✅ NODE_OPTIONS=--use-system-ca is active — TLS workaround NOT needed");
    return;
  }

  console.warn("");
  console.warn("╔══════════════════════════════════════════════════════════════╗");
  console.warn("║  ⚠️  DEV-ONLY TLS WORKAROUND ACTIVE                          ║");
  console.warn("║                                                              ║");
  console.warn("║  Node.js is configured to accept self-signed / proxy-        ║");
  console.warn("║  inspected certificates. This is a development fallback.     ║");
  console.warn("║                                                              ║");
  console.warn("║  This code path CANNOT activate in production builds.        ║");
  console.warn("║                                                              ║");
  console.warn("║  Preferred fix: set NODE_OPTIONS=--use-system-ca             ║");
  console.warn("║  in your dev script or shell profile.                        ║");
  console.warn("╚══════════════════════════════════════════════════════════════╝");
  console.warn("");

  // Set NODE_TLS_REJECT_UNAUTHORIZED=0 for the process
  // This tells Node.js to skip certificate validation entirely.
  // Again: ONLY in development, guarded above.
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

  console.log("[TLS] NODE_TLS_REJECT_UNAUTHORIZED=0 applied (dev only)");
}

/**
 * Log the current TLS configuration at startup.
 * Call this unconditionally so we always know the state.
 */
export function logTLSConfig(): void {
  console.log("[TLS] Startup config:");
  console.log(`[TLS]   NODE_ENV = ${process.env.NODE_ENV || "(not set)"}`);
  console.log(`[TLS]   NODE_OPTIONS = ${process.env.NODE_OPTIONS || "(not set — this is likely the problem!)"}`);
  console.log(`[TLS]   NODE_EXTRA_CA_CERTS = ${process.env.NODE_EXTRA_CA_CERTS || "(not set)"}`);
  console.log(`[TLS]   NODE_TLS_REJECT_UNAUTHORIZED = ${process.env.NODE_TLS_REJECT_UNAUTHORIZED || "(not set)"}`);

  if (!process.env.NODE_OPTIONS?.includes("--use-system-ca") && !process.env.NODE_EXTRA_CA_CERTS) {
    console.warn("[TLS] ⚠️  No CA trust override configured — HTTPS calls may fail with UNABLE_TO_VERIFY_LEAF_SIGNATURE");
  }
}

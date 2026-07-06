// ============================================================
// InterviewBanker — Server-Side Auth Guard
// Reusable Firebase token verification + plan-gating for API routes.
//
// Usage in any route:
//   const user = await getAuthFromRequest(request);
//   if (!user) return NextResponse.json({ error: "Auth required" }, { status: 401 });
//   if (!requirePlan(user, "pro")) return NextResponse.json({ error: "Upgrade" }, { status: 402 });
// ============================================================

import { ensureAdmin, getAdminAuth, getAdminDb } from "@/lib/firebase-admin";
import type { PlanTier } from "@/lib/plans";
import { PLANS } from "@/lib/plans";

// ── Auth User type returned by getAuthFromRequest ───────────

export interface AuthUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  subscriptionTier: PlanTier;
}

// ── Plan tier hierarchy for gating ──────────────────────────

const PLAN_LEVEL: Record<PlanTier, number> = {
  free: 0,
  pro: 1,
  premium: 2,
};

/**
 * Check whether the user's plan meets or exceeds the required tier.
 */
export function requirePlan(user: AuthUser, required: PlanTier): boolean {
  const userLevel = PLAN_LEVEL[user.subscriptionTier] ?? 0;
  const requiredLevel = PLAN_LEVEL[required] ?? 0;
  return userLevel >= requiredLevel;
}

/**
 * Get the user's plan config (limits + features).
 */
export function getUserPlanConfig(user: AuthUser) {
  return PLANS[user.subscriptionTier] || PLANS.free;
}

// ── Main entry point: verify Firebase token from request ────

/**
 * Extract and verify a Firebase Auth ID token from the request.
 * Returns the authenticated user, or null if the token is missing/invalid.
 *
 * Looks for the token in:
 *   1. Authorization: Bearer <token> header (standard)
 *   2. x-id-token header (fallback for some client setups)
 */
export async function getAuthFromRequest(
  request: Request
): Promise<AuthUser | null> {
  // Extract token
  let idToken: string | null = null;

  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    idToken = authHeader.slice(7);
  }

  if (!idToken) {
    idToken = request.headers.get("x-id-token");
  }

  if (!idToken) return null;

  // Verify against Firebase Admin
  await ensureAdmin();
  const auth = getAdminAuth();
  if (!auth) return null;

  let decoded;
  try {
    decoded = await auth.verifyIdToken(idToken);
  } catch {
    return null; // Invalid/expired token
  }

  // Get subscription tier from Firestore
  let subscriptionTier: PlanTier = "free";
  const db = getAdminDb();
  if (db) {
    try {
      const userDoc = await db.collection("users").doc(decoded.uid).get();
      if (userDoc.exists) {
        const data = userDoc.data();
        if (data && ["free", "pro", "premium"].includes(data.subscriptionTier)) {
          subscriptionTier = data.subscriptionTier as PlanTier;
        }
      }
    } catch {
      // Firestore read failed — default to "free"
    }
  }

  return {
    uid: decoded.uid,
    email: decoded.email || null,
    emailVerified: decoded.email_verified || false,
    subscriptionTier,
  };
}

/**
 * Convenience: require auth, return 401 response if missing.
 * Use in routes that must have an authenticated user.
 */
export async function requireAuth(
  request: Request
): Promise<{ user: AuthUser } | { error: Response }> {
  const user = await getAuthFromRequest(request);
  if (!user) {
    return {
      error: new Response(
        JSON.stringify({ error: "Authentication required" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
    };
  }
  return { user };
}

/**
 * Extract client IP from request headers.
 */
export function getIP(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

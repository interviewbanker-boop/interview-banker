// POST /api/auth/verify-recaptcha
// Verifies a reCAPTCHA v3 token with Google's siteverify API.
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();
    if (!token) {
      return NextResponse.json({ success: false, error: "Missing reCAPTCHA token" }, { status: 400 });
    }

    const secretKey = process.env.RECAPTCHA_SECRET_KEY;
    if (!secretKey) {
      // Graceful degradation — skip CAPTCHA if not configured
      console.warn("[reCAPTCHA] Secret key not configured — skipping verification");
      return NextResponse.json({ success: true, score: 1.0, warning: "reCAPTCHA not configured" });
    }

    const verifyRes = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${encodeURIComponent(secretKey)}&response=${encodeURIComponent(token)}`,
    });

    const result = await verifyRes.json();

    if (!result.success) {
      console.warn("[reCAPTCHA] Verification failed:", result["error-codes"]);
      return NextResponse.json(
        { success: false, score: result.score || 0, error: "reCAPTCHA verification failed" },
        { status: 400 }
      );
    }

    // reCAPTCHA v3 returns a score from 0.0 (bot) to 1.0 (human)
    const score = result.score ?? 0.5;
    const threshold = 0.5; // Allow scores >= 0.5
    const passed = score >= threshold;

    return NextResponse.json({
      success: passed,
      score,
      action: result.action,
    });
  } catch (e) {
    console.error("[reCAPTCHA] Failed:", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { success: false, error: "Internal error" },
      { status: 500 }
    );
  }
}

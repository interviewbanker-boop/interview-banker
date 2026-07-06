// POST /api/auth/send-verification
// Generates a 6-digit code + Firebase verification link, sends via SendGrid.
// Sends BOTH text/plain and text/html for deliverability.
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb, ensureAdmin } from "@/lib/firebase-admin";

const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL || "noreply@interviewbanker.com";
const FROM_NAME = "InterviewBanker";
const FROM_REPLYTO = process.env.SUPPORT_EMAIL || "interviewbanker@gmail.com";

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// ── Firebase Admin error extraction ─────────────────────────
// Firebase Admin wraps Google Identity Toolkit API errors.
// .message is often the generic "An internal error has occurred."
// We need .code, .errorInfo, and the raw server response.

function extractFirebaseError(e: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!(e instanceof Error)) {
    out.message = String(e);
    return out;
  }
  const err = e as Error & {
    code?: string;
    errorInfo?: { code?: string; message?: string };
    response?: { statusCode?: number; body?: unknown };
  };

  out.message = err.message;
  if (err.code) out.code = err.code;
  if (err.errorInfo) {
    out.errorInfoCode = err.errorInfo.code;
    out.errorInfoMessage = err.errorInfo.message;
  }
  if (err.response) {
    out.httpStatus = err.response.statusCode;
    if (err.response.body) out.responseBody = err.response.body;
  }
  // Try to capture any enumerable own property not already covered
  try {
    const extra = Object.getOwnPropertyNames(err)
      .filter((k) => !["message", "code", "errorInfo", "response", "stack"].includes(k));
    for (const k of extra) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      out[k] = (err as any)[k];
    }
  } catch { /* best-effort */ }

  return out;
}

export async function POST(request: NextRequest) {
  // ── Step 1: Parse request ─────────────────────────────────
  let idToken: string;
  try {
    const body = await request.json();
    idToken = body.idToken;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!idToken) return NextResponse.json({ error: "Missing idToken" }, { status: 400 });

  // ── Step 2: Init Admin SDK ─────────────────────────────────
  await ensureAdmin();
  const auth = getAdminAuth();
  const db = getAdminDb();
  if (!auth || !db) {
    console.warn("[Verify] Admin SDK unavailable");
    return NextResponse.json({ sent: false, error: "Admin SDK unavailable", reason: "Admin SDK unavailable", fallback: true }, { status: 503 });
  }

  // ── Step 3: Verify ID token ────────────────────────────────
  let decoded: { uid: string; email?: string; email_verified?: boolean };
  try {
    console.log("[Verify] Step 3: verifyIdToken...");
    decoded = await auth.verifyIdToken(idToken);
    console.log(`[Verify] ✓ Token verified, uid=${decoded.uid}`);
  } catch (e) {
    const fb = extractFirebaseError(e);
    console.error("[Verify] ✗ verifyIdToken FAILED:", JSON.stringify(fb, null, 2));
    return NextResponse.json({
      sent: false,
      error: `Token verification failed: ${fb.errorInfoCode || fb.code || fb.message}`,
      step: "verifyIdToken",
      firebaseError: fb,
    }, { status: 401 });
  }

  // ── Step 4: Get user record ────────────────────────────────
  let email: string;
  try {
    console.log(`[Verify] Step 4: getUser(${decoded.uid})...`);
    const user = await auth.getUser(decoded.uid);
    email = user.email!;
    console.log(`[Verify] ✓ getUser ok, email=${email}`);
  } catch (e) {
    const fb = extractFirebaseError(e);
    console.error("[Verify] ✗ getUser FAILED:", JSON.stringify(fb, null, 2));
    return NextResponse.json({
      sent: false,
      error: `Fetching user failed: ${fb.errorInfoCode || fb.code || fb.message}`,
      step: "getUser",
      firebaseError: fb,
    }, { status: 500 });
  }
  if (!email) {
    return NextResponse.json({ error: "No email on user record" }, { status: 400 });
  }

  // ── Step 5: Generate Firebase verification link ────────────
  // This is a nice-to-have secondary link in the email. The PRIMARY
  // verification mechanism is the 6-digit code (Step 6).
  // generateEmailVerificationLink calls Google Identity Toolkit API
  // which has per-project daily quotas — after heavy testing it may
  // return QUOTA_EXCEEDED / "An internal error has occurred."
  // If it fails: log it, skip the link, and continue with just the
  // 6-digit code — the email still sends and verification still works.
  let verificationLink: string | null = null;
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const linkOpts = { url: `${appUrl}/auth/verify`, handleCodeInApp: true };
    console.log(`[Verify] Step 5: generateEmailVerificationLink("${email}", ${JSON.stringify(linkOpts)})...`);
    verificationLink = await auth.generateEmailVerificationLink(email, linkOpts);
    console.log(`[Verify] ✓ Verification link generated`);
  } catch (e) {
    const fb = extractFirebaseError(e);
    const isRateLimit =
      fb.errorInfoCode === "QUOTA_EXCEEDED" ||
      fb.code === "quota-exceeded" ||
      (typeof fb.message === "string" && fb.message.toLowerCase().includes("quota")) ||
      fb.httpStatus === 429;

    // NON-FATAL: continue without the Firebase link — 6-digit code still works
    console.warn(`[Verify] ⚠️  generateEmailVerificationLink failed (NON-FATAL):`);
    console.warn(`[Verify]    code=${fb.errorInfoCode || fb.code || "unknown"}`);
    console.warn(`[Verify]    message=${fb.message}`);
    if (isRateLimit) {
      console.warn(`[Verify]    ⚠️  LIKELY QUOTA EXCEEDED from today's testing.`);
      console.warn(`[Verify]    Email will still be sent with just the 6-digit code.`);
    }
    // verificationLink stays null — email template will use a plain URL instead
  }

  // ── Step 6: Generate 6-digit code & store in Firestore ─────
  const verificationCode = generateCode();
  try {
    console.log(`[Verify] Step 6: Storing code for uid=${decoded.uid}...`);
    await db.collection("verificationCodes").doc(decoded.uid).set({
      code: verificationCode, email, generatedAt: Date.now(),
      expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0,
    });
    console.log(`[Verify] ✓ Code ${verificationCode} stored in Firestore`);
  } catch (e) {
    const fb = extractFirebaseError(e);
    console.error("[Verify] ✗ Firestore write FAILED:", JSON.stringify(fb, null, 2));
    return NextResponse.json({
      sent: false,
      error: `Firestore write failed: ${fb.errorInfoCode || fb.code || fb.message}`,
      step: "firestore",
      firebaseError: fb,
    }, { status: 500 });
  }

  // ── Step 7: Send via SendGrid ──────────────────────────────
  const apiKey = process.env.SENDGRID_API_KEY;
  if (!apiKey || apiKey.length < 10) {
    console.log("[Verify] SendGrid not configured — returning code for dev fallback");
    return NextResponse.json({
      sent: false,
      reason: "SendGrid not configured",
      code: verificationCode,
      link: verificationLink,
    });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const verifyPageUrl = `${appUrl}/auth/verify-code`;

  // Conditionally include the Firebase link section
  const linkSectionText = verificationLink
    ? `\n\nAlternatively, click this link to verify: ${verificationLink}`
    : `\n\nGo to ${verifyPageUrl} and enter the code above.`;

  const linkSectionHtml = verificationLink
    ? `<p style="color:#6b7280;font-size:13px;margin:12px 0">You can also click below to verify instantly:</p>
  <div style="text-align:center;margin:16px 0">
    <a href="${verificationLink}" style="display:inline-block;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">Verify Email</a>
  </div>`
    : `<p style="color:#6b7280;font-size:13px;margin:12px 0">Go to <a href="${verifyPageUrl}" style="color:#667eea">${verifyPageUrl}</a> and enter the code above.</p>`;

  const plainText = `Your InterviewBanker verification code is: ${verificationCode}\n\nEnter this code on the verification page to confirm your email address. This code expires in 10 minutes.${linkSectionText}\n\nIf you did not create an InterviewBanker account, you can ignore this email.\n\n— InterviewBanker Team`;

  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:system-ui,sans-serif;background:#f9fafb">
<div style="max-width:560px;margin:20px auto;background:#fff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden">
<div style="background:linear-gradient(135deg,#667eea,#764ba2);padding:24px;text-align:center">
  <h1 style="color:#fff;margin:0;font-size:20px;font-weight:600">Verify your email address</h1>
</div>
<div style="padding:28px">
  <p style="color:#374151;font-size:15px;margin:0 0 8px">Thanks for signing up. Please use the verification code below to confirm your email:</p>
  <div style="text-align:center;margin:24px 0;background:#f3f4f6;border-radius:12px;padding:24px">
    <span style="font-size:42px;font-weight:700;letter-spacing:12px;color:#1a1a2e;font-family:monospace">${verificationCode}</span>
  </div>
  <p style="color:#6b7280;font-size:13px;margin:0 0 4px">Enter this code on the verification page. It expires in 10 minutes.</p>
  ${linkSectionHtml}
</div>
<div style="border-top:1px solid #e5e7eb;padding:16px 28px;text-align:center">
  <p style="color:#9ca3af;font-size:11px;margin:0">If you did not create this account, you can safely ignore this email.</p>
  <p style="color:#9ca3af;font-size:11px;margin:4px 0 0">InterviewBanker — AI-Powered Finance Interview Prep</p>
</div>
</div></body></html>`;

  try {
    console.log(`[Verify] Step 7: Sending email to ${email} with code ${verificationCode} from ${FROM_EMAIL}...`);
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        personalizations: [{ to: [{ email }] }],
        from: { email: FROM_EMAIL, name: FROM_NAME },
        reply_to: { email: FROM_REPLYTO, name: FROM_NAME },
        subject: `${verificationCode} is your InterviewBanker verification code`,
        content: [
          { type: "text/plain", value: plainText },
          { type: "text/html", value: html },
        ],
      }),
    });

    const resBody = await res.text();
    if (res.ok) {
      console.log(`[Verify] ✅ Code ${verificationCode} sent to ${email}`);
      return NextResponse.json({ sent: true, method: "sendgrid-code" });
    }

    // Parse SendGrid's actual error message
    let sgErrorMsg = `SendGrid rejected: ${res.status}`;
    try {
      const sgError = JSON.parse(resBody);
      if (sgError.errors?.[0]?.message) {
        sgErrorMsg = `SendGrid: ${sgError.errors[0].message}`;
      }
    } catch { /* response wasn't JSON */ }

    console.error(`[Verify] ✗ SendGrid API error (${res.status}):`, resBody);
    return NextResponse.json({
      sent: false,
      error: sgErrorMsg,
      detail: resBody.slice(0, 500),
      status: res.status,
      step: "sendgrid",
    }, { status: 502 });
  } catch (e) {
    console.error("[Verify] ✗ SendGrid fetch exception:", e instanceof Error ? e.message : e);
    return NextResponse.json({
      sent: false,
      error: `SendGrid fetch failed: ${e instanceof Error ? e.message : String(e)}`,
      step: "sendgrid-fetch",
    }, { status: 500 });
  }
}

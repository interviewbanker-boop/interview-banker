// POST /api/email/send
// Sends email via SendGrid. Server-side only — requires auth.
// Body: { to, subject, text, html? }
// Requires SENDGRID_API_KEY in .env.local

import { NextRequest, NextResponse } from "next/server";
import { getAuthFromRequest } from "@/lib/auth-guard";
import { checkRateLimit } from "@/lib/rateLimit";
import { getBotScore } from "@/lib/bot-detection";

export async function POST(request: NextRequest) {
  // 1. Bot check — block bots from email endpoint (spam vector)
  if (getBotScore(request) >= 50) {
    return NextResponse.json({ error: "Access denied" }, { status: 403 });
  }

  // 2. Auth required
  const user = await getAuthFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  // 3. Rate limiting — very strict (prevents email spam)
  const rate = checkRateLimit(`email-send:${user.uid}`, 5, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded — please wait before sending another email" },
      { status: 429, headers: { "Retry-After": String(rate.resetSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const { to, subject, text, html } = body;

    if (!to || !subject || !text) {
      return NextResponse.json(
        { sent: false, error: "Missing required fields: to, subject, text" },
        { status: 400 }
      );
    }

    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey || apiKey.length < 10) {
      console.warn("[Email] SendGrid not configured — email skipped");
      return NextResponse.json({
        sent: false,
        reason: "SendGrid not configured",
      });
    }

    // Use SendGrid REST API directly (avoids @sendgrid/mail dependency)
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: {
          email: process.env.SENDGRID_FROM_EMAIL || "noreply@www.interviewbanker.com",
          name: "InterviewBanker",
        },
        subject,
        content: [
          {
            type: html ? "text/html" : "text/plain",
            value: html || text,
          },
        ],
      }),
    });

    if (res.ok) {
      console.log(`[Email] Sent "${subject}" → ${to}`);
      return NextResponse.json({ sent: true });
    } else {
      const errBody = await res.text();
      console.error(`[Email] SendGrid error ${res.status}: ${errBody}`);
      return NextResponse.json(
        { sent: false, error: `SendGrid: ${res.status}` },
        { status: 502 }
      );
    }
  } catch (e) {
    console.error("[Email] Failed:", e instanceof Error ? e.message : e);
    return NextResponse.json(
      { sent: false, error: "Internal error" },
      { status: 500 }
    );
  }
}

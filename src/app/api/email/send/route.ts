// POST /api/email/send
// Sends email via SendGrid. Server-side only — not exposed to client.
// Body: { to, subject, text, html? }
// Requires SENDGRID_API_KEY in .env.local

import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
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
          email: process.env.SENDGRID_FROM_EMAIL || process.env.SUPPORT_EMAIL || "interviewbanker@gmail.com",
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

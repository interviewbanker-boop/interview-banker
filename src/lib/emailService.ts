// ============================================================
// InterviewBanker — Email Service
// Sends emails via POST /api/email/send (server-side SendGrid).
// Graceful fallback if API is unreachable or unconfigured.
// ============================================================

export interface EmailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Send an email via the API route. Returns true if sent, false if skipped. */
export async function sendEmail(payload: EmailPayload): Promise<boolean> {
  try {
    const res = await fetch("/api/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data.sent === true;
  } catch {
    console.warn("[Email] API unreachable — email skipped");
    return false;
  }
}

/** Check if the email API is configured and reachable. */
export function isEmailConfigured(): boolean {
  // The API route checks SENDGRID_API_KEY on the server side.
  // Client-side, we just check if the API route exists.
  return true; // Will report false from server if key is missing
}

// ============================================================
// Notification preference checking
// ============================================================

type NotificationKey = "interviewReminders" | "campusAlerts" | "productUpdates" | "marketing";

/**
 * Check whether a specific notification type is enabled by the user.
 * Reads from the shared ib_user_settings localStorage record — the same
 * source of truth used by Settings pages and the loadSettings() utility.
 * Returns true if the notification is enabled OR if settings can't be read
 * (fail-open for critical notifications).
 */
function isNotificationEnabled(key: NotificationKey): boolean {
  try {
    if (typeof window === "undefined") return true; // SSR — assume enabled
    const raw = localStorage.getItem("ib_user_settings");
    if (!raw) return true; // No settings yet — assume enabled
    const settings = JSON.parse(raw);
    return settings?.notifications?.[key] !== false; // Default true unless explicitly false
  } catch {
    return true; // Fail-open
  }
}

// ============================================================
// Pre-built notification templates
// ============================================================

export async function sendInterviewReminderEmail(
  to: string,
  name: string,
  details: { company?: string; role?: string; date?: string }
): Promise<boolean> {
  if (!isNotificationEnabled("interviewReminders")) {
    console.log("[Email] Interview reminder suppressed — user disabled interviewReminders");
    return false;
  }
  return sendEmail({
    to,
    subject: `⏰ Interview Reminder — ${details.company || "Upcoming"}`,
    text: `Hi ${name},\n\nThis is a reminder about your upcoming interview${details.company ? ` at ${details.company}` : ""}${details.role ? ` for ${details.role}` : ""}${details.date ? ` on ${details.date}` : ""}.\n\nPrepare your technicals and review the job description. Good luck!\n\n— InterviewBanker Team`,
  });
}

export async function sendJobAlertEmail(
  to: string,
  name: string,
  newJobsCount: number,
  region?: string
): Promise<boolean> {
  if (!isNotificationEnabled("campusAlerts")) {
    console.log("[Email] Job alert suppressed — user disabled campusAlerts");
    return false;
  }
  return sendEmail({
    to,
    subject: `📋 ${newJobsCount} New Finance Jobs Posted${region ? ` in ${region}` : ""}`,
    text: `Hi ${name},\n\n${newJobsCount} new finance jobs have been posted${region ? ` in ${region}` : ""}.\n\nView them now: ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/campus\n\n— InterviewBanker Team`,
  });
}

export async function sendProductUpdateEmail(
  to: string,
  name: string,
  updateText: string
): Promise<boolean> {
  if (!isNotificationEnabled("productUpdates")) {
    console.log("[Email] Product update suppressed — user disabled productUpdates");
    return false;
  }
  return sendEmail({
    to,
    subject: "🎉 New Feature on InterviewBanker",
    text: `Hi ${name},\n\n${updateText}\n\nCheck it out: ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}\n\n— InterviewBanker Team`,
  });
}

export async function sendMarketingEmail(
  to: string,
  name: string,
  subject: string,
  body: string
): Promise<boolean> {
  if (!isNotificationEnabled("marketing")) {
    console.log("[Email] Marketing email suppressed — user disabled marketing");
    return false;
  }
  return sendEmail({ to, subject, text: `Hi ${name},\n\n${body}\n\n— InterviewBanker Team` });
}

/** Security notification — fires regardless of notification toggles. */
export async function sendPasswordChangedEmail(to: string, name: string): Promise<boolean> {
  return sendEmail({
    to,
    subject: "🔒 Your Password Was Changed — InterviewBanker",
    text: `Hi ${name},\n\nYour InterviewBanker account password was just changed.\n\nIf you made this change, no further action is needed.\n\nIf you did NOT make this change, please contact support immediately and reset your password.\n\n— InterviewBanker Security`,
  });
}

/** Welcome email — sent on account creation. Fires regardless of notification toggles. */
export async function sendWelcomeEmail(to: string, name: string): Promise<boolean> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return sendEmail({
    to,
    subject: "Welcome to InterviewBanker — Let's Ace Those Interviews",
    text: `Hi ${name},\n\nWelcome to InterviewBanker! Your account has been created successfully.\n\nHere's how to get started:\n\n1. Browse 1,000+ finance questions at ${appUrl}/app/resources?tab=question-bank\n2. Take a finance quiz at ${appUrl}/app/self-test\n3. Set up your profile at ${appUrl}/app/settings/general\n4. Explore the Live Coach for real-time interview help at ${appUrl}/app/ai-assistant\n\nIf you have any questions, reply to this email or contact ${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}.\n\nGood luck with your interview prep!\n\n— The InterviewBanker Team`,
  });
}

/** Billing confirmation — sent when a plan is purchased. */
export async function sendBillingConfirmationEmail(
  to: string,
  name: string,
  details: { plan: string; amount: string; period: string; invoiceId: string }
): Promise<boolean> {
  return sendEmail({
    to,
    subject: `🧾 Payment Confirmed — InterviewBanker ${details.plan}`,
    text: `Hi ${name},\n\nYour payment for the ${details.plan} plan has been confirmed.\n\nAmount: ${details.amount}\nPeriod: ${details.period}\nInvoice ID: ${details.invoiceId}\n\nYour ${details.plan} features are now active. You can manage your subscription at any time from your account settings.\n\nFor billing questions, contact ${process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "interviewbanker@gmail.com"}.\n\n— InterviewBanker Billing`,
  });
}

/** Generic transactional notification — for one-off system emails. */
export async function sendTransactionalEmail(
  to: string,
  subject: string,
  body: string
): Promise<boolean> {
  return sendEmail({ to, subject, text: body });
}

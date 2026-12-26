import { logger } from "./logger";
import { ContactMessageInput } from "./types";
import { escapeHtml } from "./validation";

const RESEND_API_URL = "https://api.resend.com/emails";

export function isEmailNotificationConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

/**
 * Sends a transactional contact notification via Resend when RESEND_API_KEY is configured.
 * Uses native fetch to avoid extra runtime dependencies.
 */
export async function sendContactNotificationEmail(
  input: Omit<ContactMessageInput, "website" | "turnstileToken">,
  fallbackRecipient: string,
  requestId: string
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const recipient = (process.env.CONTACT_TO_EMAIL?.trim() || fallbackRecipient).trim();
  if (!apiKey || !recipient) {
    return false;
  }

  const from =
    process.env.CONTACT_FROM_EMAIL?.trim() || "Portfolio Contact <onboarding@resend.dev>";

  const safeName = escapeHtml(input.name);
  const safeEmail = escapeHtml(input.email);
  const safeSubject = escapeHtml(input.subject);
  const safeMessage = escapeHtml(input.message).replace(/\r?\n/g, "<br />");

  const response = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [recipient],
      reply_to: input.email,
      subject: `[Portfolio] ${input.subject}`,
      text: `From: ${input.name} <${input.email}>\nSubject: ${input.subject}\n\n${input.message}`,
      html: `<div style="font-family:system-ui,sans-serif;line-height:1.6;color:#242625">
        <h2 style="margin:0 0 12px;color:#46676c">New Portfolio Message</h2>
        <p><strong>Name:</strong> ${safeName}<br />
        <strong>Email:</strong> ${safeEmail}<br />
        <strong>Subject:</strong> ${safeSubject}</p>
        <div style="padding:12px 16px;border-radius:8px;background:#f4f5f4;border:1px solid #cbc5ab">${safeMessage}</div>
      </div>`,
    }),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    logger.warn("contact.email_failed", {
      requestId,
      route: "/api/contact",
      status: response.status,
    });
    return false;
  }

  logger.info("contact.email_sent", {
    requestId,
    route: "/api/contact",
    status: response.status,
  });
  return true;
}

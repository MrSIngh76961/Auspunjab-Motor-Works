import "server-only";
import { resend, EMAIL_FROM } from "@/lib/email/client";
import { isNotificationEnabled, type NotificationKey } from "@/lib/settings/dal";
import { isUserSubscribedToEmail } from "@/lib/auth/dal";

export async function sendEmail({
  to,
  subject,
  html,
  notificationKey,
  userId,
  attachments
}: {
  to: string;
  subject: string;
  html: string;
  notificationKey?: NotificationKey;
  /** When set, also skips sending if this customer has turned off email notifications in their own settings. */
  userId?: string;
  attachments?: { filename: string; content: Buffer }[];
}): Promise<{ sent: boolean }> {
  try {
    if (notificationKey && !(await isNotificationEnabled(notificationKey))) return { sent: false };
    if (userId && !(await isUserSubscribedToEmail(userId))) return { sent: false };
    const { error } = await resend.emails.send({ from: EMAIL_FROM, to, subject, html, attachments });
    if (error) {
      console.error("Resend send error", { to, subject, error });
      return { sent: false };
    }
    return { sent: true };
  } catch (error) {
    // Email delivery is best-effort -- a Resend outage must never block a booking, status change, or invoice flow.
    console.error("Failed to send email", { to, subject, error });
    return { sent: false };
  }
}

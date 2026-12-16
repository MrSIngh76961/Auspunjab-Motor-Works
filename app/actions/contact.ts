"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { notifyAllAdmins } from "@/lib/notifications/create";
import { EMAIL_RE } from "@/lib/validation";

export type ContactFormState = { error?: string; success?: boolean } | undefined;

export async function submitContactMessage(_state: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (name.length < 2) return { error: "Enter your full name." };
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
  if (phone.length < 6) return { error: "Enter a valid phone number." };
  if (!subject) return { error: "Choose a subject." };
  if (message.length < 5) return { error: "Enter your message." };

  const supabase = createServiceClient();
  const { data: created, error } = await supabase
    .from("contact_messages")
    .insert({ name, email, phone, subject, message })
    .select("id")
    .single();
  if (error || !created) return { error: "Could not send your message. Please try again." };

  await notifyAllAdmins({
    category: "Messages",
    title: "New contact message",
    message: `${name} sent a message about "${subject}".`,
    actionPath: "/admin/messages",
    resource: "messages"
  });

  return { success: true };
}

"use server";

import { createServiceClient } from "@/lib/supabase/server";
import { EMAIL_RE } from "@/lib/validation";

export type NewsletterFormState = { error?: string; success?: boolean } | undefined;

export async function subscribeNewsletter(_state: NewsletterFormState, formData: FormData): Promise<NewsletterFormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address." };

  const supabase = createServiceClient();
  const { data: existing } = await supabase.from("newsletter_subscribers").select("id, unsubscribed_at").eq("email", email).maybeSingle();

  if (existing) {
    if (existing.unsubscribed_at) {
      const { error } = await supabase.from("newsletter_subscribers").update({ unsubscribed_at: null }).eq("id", existing.id);
      if (error) return { error: "Could not subscribe. Please try again." };
    }
    return { success: true };
  }

  const { error } = await supabase.from("newsletter_subscribers").insert({ email });
  if (error) return { error: "Could not subscribe. Please try again." };

  return { success: true };
}

import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";

export type NewsletterSubscriberRecord = {
  id: string;
  email: string;
  unsubscribed_at: string | null;
  created_at: string;
};

export const getAllNewsletterSubscribers = cache(async (): Promise<NewsletterSubscriberRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("newsletter_subscribers")
    .select("id, email, unsubscribed_at, created_at")
    .order("created_at", { ascending: false });
  return data ?? [];
});

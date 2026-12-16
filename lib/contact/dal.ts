import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";

export type ContactMessageRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

export const getAllContactMessages = cache(async (): Promise<ContactMessageRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("contact_messages")
    .select("id, name, email, phone, subject, message, status, admin_notes, created_at")
    .order("created_at", { ascending: false });
  return data ?? [];
});

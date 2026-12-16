import "server-only";
import { cache } from "react";
import { getSessionPayload } from "@/lib/auth/session";
import { createServiceClient } from "@/lib/supabase/server";

export type NotificationRecord = {
  id: string;
  category: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
};

// Notifications are shared infra for both roles (customer and admin), so this reads the
// session directly rather than via verifySession()/verifyAdmin() -- those redirect based on
// role and would bounce whichever role didn't match out of the page that's rendering them.
export const getMyNotifications = cache(async (): Promise<NotificationRecord[]> => {
  const session = await getSessionPayload();
  if (!session?.userId) return [];

  const supabase = createServiceClient();

  const { data } = await supabase
    .from("notifications")
    .select("id, category, title, message, is_read, created_at")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(50);

  return data ?? [];
});

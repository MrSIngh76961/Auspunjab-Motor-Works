import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/server";
import type { StaffPermissions } from "@/lib/auth/admin-permissions";

export type StaffAccountRecord = {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  permissions: StaffPermissions | null;
};

export const getAllStaffAdmin = cache(async (): Promise<StaffAccountRecord[]> => {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from("users")
    .select("id, name, email, is_active, created_at, permissions")
    .eq("role", "admin")
    .eq("admin_role", "service_staff")
    .order("created_at", { ascending: false });

  return (data ?? []) as StaffAccountRecord[];
});

import type { Metadata } from "next";
import { AdminAuthPanel } from "@/components/sections/admin-auth-panel";

export const metadata: Metadata = {
  title: "Admin Login | AUS PUNJAB MOTOR",
  description: "Sign in to the AUS PUNJAB MOTOR workshop admin dashboard."
};

export default function AdminLoginPage() {
  return <AdminAuthPanel />;
}

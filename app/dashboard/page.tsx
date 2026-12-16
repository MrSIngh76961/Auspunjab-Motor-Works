import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Customer Dashboard | AUS PUNJAB MOTOR",
  description: "Manage your AUS PUNJAB MOTOR appointments, vehicles, invoices, and service history."
};

export default function DashboardPage() {
  redirect("/account");
}

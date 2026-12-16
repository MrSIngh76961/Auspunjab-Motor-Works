import type { Metadata } from "next";
import { PortalDashboard } from "@/components/customer/portal-dashboard";
import { verifySession } from "@/lib/auth/dal";
import { getMyVehicles } from "@/lib/vehicles/dal";
import { getMyAppointments } from "@/lib/appointments/dal";
import { getMyInvoices } from "@/lib/invoices/dal";

export const metadata: Metadata = {
  title: "Customer Portal | AUS PUNJAB MOTOR",
  description: "Manage your AUS PUNJAB MOTOR appointments, vehicles, invoices, reviews, offers, and profile."
};

export default async function AccountPage() {
  await verifySession();
  const [vehicles, appointments, invoices] = await Promise.all([getMyVehicles(), getMyAppointments(), getMyInvoices()]);
  return <PortalDashboard vehicles={vehicles} appointments={appointments} invoices={invoices} />;
}

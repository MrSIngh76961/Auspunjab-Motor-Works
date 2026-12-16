import type { Metadata } from "next";
import { AdminDashboard } from "@/components/admin/admin-pages";
import { verifyAdminSection, canAccessAdminSection } from "@/lib/auth/dal";
import { getAllAppointmentsAdmin } from "@/lib/appointments/dal";
import { getAllCustomersAdmin } from "@/lib/customers/dal";
import { getAllInvoicesAdmin } from "@/lib/invoices/dal";
import { getAllVehiclesAdmin } from "@/lib/vehicles/dal";
import { getAllTransactionsAdmin } from "@/lib/transactions/dal";

export const metadata: Metadata = {
  title: "Admin Dashboard | AUS PUNJAB MOTOR",
  description: "AUS PUNJAB MOTOR workshop management dashboard."
};

export default async function AdminPage() {
  const session = await verifyAdminSection("dashboard");
  const isStaff = session.adminRole === "service_staff";

  // A staff account without a given module's permission shouldn't see that module's data
  // anywhere, including as a dashboard preview -- not just when opening its own section page.
  const [canSeeAppointments, canSeeCustomers, canSeeInvoices] = await Promise.all([
    canAccessAdminSection("appointments"),
    canAccessAdminSection("customers"),
    canAccessAdminSection("invoices")
  ]);

  const [appointments, customers, invoices, vehicles, transactions] = await Promise.all([
    canSeeAppointments ? getAllAppointmentsAdmin() : Promise.resolve([]),
    canSeeCustomers ? getAllCustomersAdmin() : Promise.resolve([]),
    canSeeInvoices ? getAllInvoicesAdmin() : Promise.resolve([]),
    getAllVehiclesAdmin(),
    getAllTransactionsAdmin()
  ]);
  return (
    <AdminDashboard
      appointments={appointments}
      customerCount={customers.length}
      invoices={invoices}
      vehicleCount={vehicles.length}
      // Transactions back the revenue chart/drilldown and payment-method split -- staff never
      // sees those on the dashboard, same as the Transactions section being off by default.
      transactions={isStaff ? [] : transactions}
    />
  );
}

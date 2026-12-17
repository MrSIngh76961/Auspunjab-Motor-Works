import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminSection } from "@/components/admin/admin-pages";
import { verifyAdmin, verifyAdminSection, canAccessAdminSection } from "@/lib/auth/dal";
import type { AdminResource } from "@/lib/auth/admin-permissions";
import { getAllStaffAdmin } from "@/lib/staff/dal";
import { getAllServicesAdmin, getActiveServiceOptions } from "@/lib/services/dal";
import { getSlotStatusForDateAdmin, getAllSlotDefsAdmin } from "@/lib/slots/dal";
import { getAllOffersAdmin } from "@/lib/offers/dal";
import { getAllAppointmentsAdmin } from "@/lib/appointments/dal";
import { getAllQuickBookings } from "@/lib/quick-bookings/dal";
import { getAllContactMessages } from "@/lib/contact/dal";
import { getAllNewsletterSubscribers } from "@/lib/newsletter/dal";
import { getAllInvoicesAdmin, getCompletedAppointmentsWithoutInvoice } from "@/lib/invoices/dal";
import { getAllTransactionsAdmin } from "@/lib/transactions/dal";
import { getAllCustomersAdmin } from "@/lib/customers/dal";
import { getAllReviewsAdmin } from "@/lib/reviews/dal";
import { getAllVehiclesAdmin } from "@/lib/vehicles/dal";
import { getMyNotifications } from "@/lib/notifications/dal";
import {
  getWorkshopProfile,
  getWorkingHours,
  getNotificationSettings,
  getNotificationInAppSettings,
  getAdminNotificationSettings,
  getAppointmentSettings
} from "@/lib/settings/dal";
import { todayInMelbourne } from "@/lib/datetime/melbourne";

const sections = [
  "appointments",
  "quick-bookings",
  "calendar",
  "customers",
  "vehicles",
  "services",
  "invoices",
  "transactions",
  "reviews",
  "offers",
  "messages",
  "newsletter",
  "notifications",
  "settings",
  "staff",
  "help"
] as const;

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}
export const metadata: Metadata = {
  title: "Admin Management | AUS PUNJAB MOTOR",
  description: "Manage AUS PUNJAB MOTOR workshop operations."
};

export default async function AdminSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!sections.includes(section as (typeof sections)[number])) notFound();

  // Plain "is this an authenticated admin" check only -- canAccessAdminSection below is what
  // decides per-resource access, and renders an in-page "Access denied" state on denial instead
  // of redirecting (verifyAdminSection enforces by redirecting, which is right for Server
  // Actions and direct routes, but would skip the nicer UI a direct page hit deserves here).
  await verifyAdmin();
  const allowed = await canAccessAdminSection(section as AdminResource);
  if (!allowed) return <AdminSection section={section} accessDenied />;

  if (section === "staff") {
    const staffAccounts = await getAllStaffAdmin();
    return <AdminSection section={section} staffAccounts={staffAccounts} />;
  }

  if (section === "services") {
    await verifyAdminSection("services");
    const services = await getAllServicesAdmin();
    return <AdminSection section={section} services={services} />;
  }

  if (section === "calendar") {
    await verifyAdminSection("calendar");
    const today = todayInMelbourne();
    const [slots, serviceOptions] = await Promise.all([getSlotStatusForDateAdmin(today), getActiveServiceOptions()]);
    return <AdminSection section={section} initialDate={today} slots={slots} serviceOptions={serviceOptions} />;
  }

  if (section === "offers") {
    await verifyAdminSection("offers");
    const offers = await getAllOffersAdmin();
    return <AdminSection section={section} offers={offers} />;
  }

  if (section === "appointments") {
    await verifyAdminSection("appointments");
    const appointments = await getAllAppointmentsAdmin();
    return <AdminSection section={section} appointments={appointments} />;
  }

  if (section === "quick-bookings") {
    await verifyAdminSection("quick-bookings");
    const [quickBookings, serviceOptions] = await Promise.all([getAllQuickBookings(), getActiveServiceOptions()]);
    return <AdminSection section={section} quickBookings={quickBookings} serviceOptions={serviceOptions} />;
  }

  if (section === "messages") {
    await verifyAdminSection("messages");
    const messages = await getAllContactMessages();
    return <AdminSection section={section} messages={messages} />;
  }

  if (section === "newsletter") {
    await verifyAdminSection("newsletter");
    const subscribers = await getAllNewsletterSubscribers();
    return <AdminSection section={section} subscribers={subscribers} />;
  }

  if (section === "invoices") {
    await verifyAdminSection("invoices");
    const [invoices, uninvoicedAppointments, serviceOptions] = await Promise.all([
      getAllInvoicesAdmin(),
      getCompletedAppointmentsWithoutInvoice(),
      getActiveServiceOptions()
    ]);
    return (
      <AdminSection
        section={section}
        invoices={invoices}
        uninvoicedAppointments={uninvoicedAppointments}
        serviceOptions={serviceOptions}
      />
    );
  }

  if (section === "transactions") {
    await verifyAdminSection("transactions");
    const transactions = await getAllTransactionsAdmin();
    return <AdminSection section={section} transactions={transactions} />;
  }

  if (section === "customers") {
    await verifyAdminSection("customers");
    const customers = await getAllCustomersAdmin();
    return <AdminSection section={section} customers={customers} />;
  }

  if (section === "reviews") {
    await verifyAdminSection("reviews");
    const reviews = await getAllReviewsAdmin();
    return <AdminSection section={section} reviews={reviews} />;
  }

  if (section === "vehicles") {
    await verifyAdminSection("vehicles");
    const vehicles = await getAllVehiclesAdmin();
    return <AdminSection section={section} vehicles={vehicles} />;
  }

  if (section === "notifications") {
    await verifyAdminSection("notifications");
    const notifications = await getMyNotifications();
    return <AdminSection section={section} notifications={notifications} />;
  }

  if (section === "settings") {
    await verifyAdminSection("settings");
    const [workshopProfile, workingHours, notificationSettings, notificationInAppSettings, adminNotificationSettings, appointmentSettings, slotDefs] =
      await Promise.all([
        getWorkshopProfile(),
        getWorkingHours(),
        getNotificationSettings(),
        getNotificationInAppSettings(),
        getAdminNotificationSettings(),
        getAppointmentSettings(),
        getAllSlotDefsAdmin()
      ]);
    return (
      <AdminSection
        section={section}
        workshopProfile={workshopProfile}
        workingHours={workingHours}
        notificationSettings={notificationSettings}
        notificationInAppSettings={notificationInAppSettings}
        adminNotificationSettings={adminNotificationSettings}
        appointmentSettings={appointmentSettings}
        slotDefs={slotDefs}
      />
    );
  }

  if (section === "help") {
    await verifyAdminSection("help");
    return <AdminSection section={section} />;
  }

  return <AdminSection section={section} />;
}

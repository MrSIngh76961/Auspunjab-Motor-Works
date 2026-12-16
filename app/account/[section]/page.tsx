import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortalSectionPage } from "@/components/customer/portal-sections";
import type { AccountSection } from "@/lib/customer/mock-data";
import { getCurrentUser, getMySettings, verifySession } from "@/lib/auth/dal";
import { getMyVehicles } from "@/lib/vehicles/dal";
import { getActiveOffers } from "@/lib/offers/dal";
import { getMyAppointments } from "@/lib/appointments/dal";
import { getMyInvoices } from "@/lib/invoices/dal";
import { getMyReviews } from "@/lib/reviews/dal";

const sections = [
  "appointments",
  "vehicles",
  "invoices",
  "reviews",
  "offers",
  "notifications",
  "profile",
  // "settings", -- customer settings page disabled
  "help"
] as const;

type RouteSection = (typeof sections)[number];

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

export const metadata: Metadata = {
  title: "Customer Portal | AUS PUNJAB MOTOR",
  description: "Explore your AUS PUNJAB MOTOR customer portal."
};

export default async function AccountSectionPage({
  params,
  searchParams
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ focus?: string; action?: string; tab?: string }>;
}) {
  const { section } = await params;

  if (!sections.includes(section as RouteSection)) notFound();

  if (section === "profile") {
    await verifySession();
    const [profile, settings, vehicles, appointments] = await Promise.all([
      getCurrentUser(),
      getMySettings(),
      getMyVehicles(),
      getMyAppointments()
    ]);
    return (
      <PortalSectionPage
        section={section as Exclude<AccountSection, "dashboard">}
        profile={profile ?? undefined}
        settings={settings}
        vehicles={vehicles}
        appointments={appointments}
      />
    );
  }

  // if (section === "settings") {
  //   await verifySession();
  //   const [profile, settings] = await Promise.all([getCurrentUser(), getMySettings()]);
  //   return (
  //     <PortalSectionPage section={section as Exclude<AccountSection, "dashboard">} profile={profile ?? undefined} settings={settings} />
  //   );
  // }

  if (section === "vehicles") {
    await verifySession();
    const [vehicles, appointments] = await Promise.all([getMyVehicles(), getMyAppointments()]);
    return <PortalSectionPage section={section as Exclude<AccountSection, "dashboard">} vehicles={vehicles} appointments={appointments} />;
  }

  if (section === "offers") {
    await verifySession();
    const offers = await getActiveOffers();
    return <PortalSectionPage section={section as Exclude<AccountSection, "dashboard">} offers={offers} />;
  }

  if (section === "appointments") {
    await verifySession();
    const [appointments, { focus, action, tab }] = await Promise.all([getMyAppointments(), searchParams]);
    return (
      <PortalSectionPage
        section={section as Exclude<AccountSection, "dashboard">}
        appointments={appointments}
        focusAppointmentId={focus}
        focusAction={action}
        appointmentsTab={tab}
      />
    );
  }

  if (section === "invoices") {
    await verifySession();
    const [invoices, { focus }] = await Promise.all([getMyInvoices(), searchParams]);
    return (
      <PortalSectionPage
        section={section as Exclude<AccountSection, "dashboard">}
        invoices={invoices}
        focusInvoiceId={focus}
      />
    );
  }

  if (section === "reviews") {
    await verifySession();
    const reviews = await getMyReviews();
    return <PortalSectionPage section={section as Exclude<AccountSection, "dashboard">} reviews={reviews} />;
  }

  return <PortalSectionPage section={section as Exclude<AccountSection, "dashboard">} />;
}

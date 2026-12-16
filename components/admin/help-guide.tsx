"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { ChevronDown, LifeBuoy } from "lucide-react";
import { SectionTitle } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";

type GuideEntry = { title: string; image?: string; body: ReactNode };

function Screenshot({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#e0e9e0]">
      <Image src={src} alt={alt} width={1366} height={577} className="w-full" />
    </div>
  );
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

const ADMIN_ENTRIES: GuideEntry[] = [
  {
    title: "Dashboard",
    image: "/help-guide/dashboard.jpg",
    body: (
      <p>
        The home screen after logging in. It gives a quick snapshot of the business: today&apos;s appointments, bookings waiting
        for approval, total customers, vehicles serviced, outstanding invoice value, and total revenue from paid invoices. It
        also shows a weekly appointments chart, a revenue comparison (this week vs last week, this month vs last month), and a
        breakdown of how customers are paying (cash, card/EFTPOS, other). A banner at the top shows whether the workshop is
        currently open or closed, based on the hours set in Settings.
      </p>
    )
  },
  {
    title: "Appointments",
    image: "/help-guide/appointments.jpg",
    body: (
      <Bullets
        items={[
          "Pending requests need an approve or reject decision (unless \"Admin approval\" is off in Settings, in which case bookings confirm themselves automatically).",
          "Confirmed appointments can be moved to \"In Progress\" once work starts, then marked Completed.",
          "Completing an appointment lets the admin enter the final bill amount, which automatically creates an invoice for that customer.",
          "Appointments can also be rejected, cancelled, or marked No Show at the appropriate stage.",
          "A customer's reschedule request shows up for admin approval or decline — it never happens automatically.",
          "An admin can reschedule an appointment directly on the customer's behalf; this is auto-confirmed immediately.",
          "Every appointment keeps a history of past reschedules for reference."
        ]}
      />
    )
  },
  {
    title: "Quick Bookings",
    image: "/help-guide/quick-bookings.jpg",
    body: (
      <p>
        A simpler enquiry form (name, phone, rough service needed, preferred date) for people who just want a callback rather
        than completing a full booking. These show up as a lead list with a status an admin updates manually: New → Contacted
        → Converted → Closed. No automatic emails are tied to this — it&apos;s purely a follow-up tracker for staff.
      </p>
    )
  },
  {
    title: "Calendar",
    image: "/help-guide/calendar.jpg",
    body: (
      <p>
        A visual day/week view of all booked slots, so staff can see what&apos;s scheduled at a glance and block out specific
        time slots (e.g. a public holiday, or a fully-booked day for something off-system).
      </p>
    )
  },
  {
    title: "Customers",
    image: "/help-guide/customers.jpg",
    body: (
      <Bullets
        items={[
          "Create a new customer account manually (useful for someone who calls in rather than signing up online).",
          "View a customer's full history — vehicles, appointments, invoices.",
          "Deactivate a customer's account to block their login (their records stay intact, access is just suspended). Reactivating restores access."
        ]}
      />
    )
  },
  {
    title: "Vehicles",
    image: "/help-guide/vehicles.jpg",
    body: <p>A master list of every vehicle on file across all customers — useful for searching service history by registration plate.</p>
  },
  {
    title: "Services",
    image: "/help-guide/services.jpg",
    body: (
      <p>
        The list of services the workshop offers (used in booking, invoicing, and the public website). Services can be added,
        edited, or deactivated. Deactivating a service hides it from new bookings/invoices but keeps it attached to any past
        records it&apos;s already used in.
      </p>
    )
  },
  {
    title: "Invoices & Quotations",
    image: "/help-guide/invoices.jpg",
    body: (
      <Bullets
        items={[
          "Invoices are created automatically (when an appointment is marked Completed) or manually (for walk-in customers with no prior booking).",
          "Quotations are estimates — they look like an invoice but are marked separately, and don't count toward Outstanding or Revenue totals until converted into a real invoice.",
          "Converting a quotation creates a brand-new invoice; it does not turn the quotation itself into one. The original quotation stays on record, stamped as \"already converted,\" as a paper trail.",
          "Editing is only possible while Outstanding (unpaid) and not already converted. Once paid, or once a quotation has converted, it's locked — this protects the financial record.",
          "Changing the registration number while editing doesn't rename the old vehicle record — it attaches the invoice to a different vehicle already on file, or creates a brand-new one. This keeps every vehicle's service history accurate.",
          "Marking an invoice Paid requires picking a payment method (Cash, EFTPOS, Card, Bank Transfer, Other) and permanently records that transaction.",
          "Deleting is available for any status, including already-paid invoices — useful for cleaning up test entries or genuine mistakes. Deleting a paid invoice also removes its recorded payment. If it came from a converted quotation, that quotation simply resets to \"not yet converted.\"",
          "Invoices can be emailed to the customer at any time with one click (as a PDF) — this always sends, regardless of that customer's notification preferences, since it's a direct action rather than an automatic notification."
        ]}
      />
    )
  },
  {
    title: "Transactions",
    image: "/help-guide/transactions.jpg",
    body: <p>A log of every payment recorded against an invoice — the cash/payment history, filterable by date or payment method, used for reconciling takings.</p>
  },
  {
    title: "Reviews",
    image: "/help-guide/reviews.jpg",
    body: (
      <p>
        Customers can leave a review after a completed service. New reviews sit as Pending until an admin approves or rejects
        them — nothing goes public automatically. Approved reviews are Published on the website; a published review can later
        be unpublished or re-published at any time without losing it.
      </p>
    )
  },
  {
    title: "Offers",
    image: "/help-guide/offers.jpg",
    body: (
      <p>
        Promotional deals shown on the public website. Each has a start and end date and shows one of four states
        automatically: Scheduled (starts in future), Active (live now), Expired (end date passed), or Inactive (manually
        turned off). Offers can be duplicated to quickly create a similar one.
      </p>
    )
  },
  {
    title: "Messages",
    image: "/help-guide/messages.jpg",
    body: <p>Contact-form submissions from the public website land here as a simple inbox, with a status admins update to track which enquiries have been handled.</p>
  },
  {
    title: "Newsletter",
    image: "/help-guide/newsletter.jpg",
    body: <p>A list of people who&apos;ve subscribed for updates via the website — currently a subscriber list to manage/export, it doesn&apos;t send bulk emails from within the app yet.</p>
  },
  {
    title: "Notifications",
    image: "/help-guide/notifications.jpg",
    body: <p>The bell icon shows admin-facing alerts — new bookings, cancellations, payments received, new reviews, new customer sign-ups, and more — so staff don&apos;t have to keep refreshing each section.</p>
  }
];

const CUSTOMER_ENTRIES: GuideEntry[] = [
  {
    title: "Booking an appointment",
    body: (
      <p>
        A logged-in customer picks a service, a vehicle from their garage (or adds a new one), and an available date/time
        slot. Only slots within working hours, and not already fully booked or blocked by the admin, are offered. Depending on
        the &quot;Admin approval&quot; setting, a new booking either needs the workshop&apos;s confirmation first or is
        confirmed immediately. A guest can also book directly from the website; this creates their account automatically,
        with a link to set up their password.
      </p>
    )
  },
  {
    title: "Managing appointments",
    body: (
      <p>
        From &quot;My Appointments,&quot; a customer sees upcoming, completed, and cancelled bookings. They can request a new
        date/time for a confirmed appointment, but this is a request only — the workshop must approve it before it takes
        effect. Customers cannot cancel an appointment themselves from the portal — cancelling has to go through the workshop
        directly.
      </p>
    )
  },
  {
    title: "Vehicles (garage)",
    body: (
      <p>
        Customers manage their own vehicles — adding a car (make, model, year, plate, fuel type, odometer reading), editing
        details, and removing one they no longer need. Removing a vehicle doesn&apos;t delete its service history; it just
        takes it off their active list. One vehicle can be marked &quot;primary&quot; — simply what&apos;s pre-selected first
        when booking.
      </p>
    )
  },
  {
    title: "Invoices & quotations",
    body: (
      <p>
        Customers can view and download a PDF of every real invoice on their account, with its status (Outstanding or Paid)
        and running totals. Quotations aren&apos;t shown in this list — they&apos;re only communicated by email, since
        they&apos;re an estimate rather than a bill. All payments happen in person at the workshop; there&apos;s no online
        payment button.
      </p>
    )
  },
  {
    title: "Reviews",
    body: (
      <p>
        After a completed service, a customer can leave a star rating and written review. While pending approval they can
        edit or delete it; once the workshop approves or rejects it, it&apos;s locked from further changes on their end.
      </p>
    )
  },
  {
    title: "Account settings",
    body: (
      <p>
        Customers can update personal details, change their password, and choose which notifications they want — email, SMS,
        appointment reminders, marketing offers. Turning off &quot;email notifications&quot; stops all of that customer&apos;s
        automatic emails (confirmations, reschedule updates, invoices, payment receipts) — a single master switch for that
        customer, separate from the workshop-wide toggles in admin Settings. It doesn&apos;t affect emails staff send
        manually, like re-sending an invoice PDF.
      </p>
    )
  },
  {
    title: "Notifications",
    body: <p>A bell/notification centre inside the portal shows updates relevant to the customer — booking confirmations, status changes, invoice and payment updates — as a running log, separate from (and in addition to) email.</p>
  }
];

const EMAIL_ROWS: { when: string; who: string; toggle: string }[] = [
  { when: "Customer submits a new booking (admin approval required)", who: "Customer", toggle: "Booking Received" },
  { when: "Booking auto-confirms (admin approval off)", who: "Customer", toggle: "Appointment Approved" },
  { when: "Admin approves a pending booking", who: "Customer", toggle: "Appointment Approved" },
  { when: "Admin rejects a pending booking", who: "Customer", toggle: "Appointment Rejected" },
  { when: "Admin cancels an appointment", who: "Customer", toggle: "Appointment Cancelled" },
  { when: "Admin reschedules, or declines a customer's reschedule request", who: "Customer", toggle: "Appointment Rescheduled" },
  { when: "Admin marks a service Completed", who: "Customer", toggle: "Service Completed / Invoice Generated" },
  { when: "An invoice is created (completed job, manual walk-in, or converted quotation)", who: "Customer", toggle: "Invoice Generated" },
  { when: "A quotation is created", who: "Customer", toggle: "Quotation Generated" },
  { when: "An invoice is marked Paid — any payment method, including Cash", who: "Customer", toggle: "Payment Received" },
  { when: "A new customer account is created via a booking or invoice", who: "Customer", toggle: "Account Created" },
  { when: "Admin clicks \"Email invoice\" manually", who: "Customer", toggle: "Always sends — ignores the toggle and the customer's own email preference" },
  { when: "Password reset request", who: "Whoever requested it", toggle: "Always sends — security email, no toggle" }
];

function GuideAccordion({ entries, defaultOpen }: { entries: GuideEntry[]; defaultOpen?: string }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? entries[0]?.title ?? null);
  return (
    <div className="space-y-2">
      {entries.map((entry) => {
        const isOpen = open === entry.title;
        return (
          <div key={entry.title} className="overflow-hidden rounded-xl border border-[#e0e9e0]">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : entry.title)}
              className="flex w-full items-center justify-between gap-3 bg-[#f8faf6] px-4 py-3 text-left text-sm font-bold text-[#193229]"
            >
              {entry.title}
              <ChevronDown size={16} className={`shrink-0 text-[#65756c] transition-transform ${isOpen ? "rotate-180" : ""}`} />
            </button>
            {isOpen && (
              <div className="space-y-3 px-4 py-3 text-sm leading-6 text-[#45554c]">
                {entry.image && <Screenshot src={entry.image} alt={`${entry.title} screen`} />}
                {entry.body}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const TABS = ["Admin Guide", "Customer Guide", "Emails & Notifications", "Settings Explained"] as const;
type Tab = (typeof TABS)[number];

export function HelpGuideManager({ title, description, navTitle }: { title: string; description: string; navTitle: string }) {
  const [tab, setTab] = useState<Tab>("Admin Guide");

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-black uppercase tracking-wide transition ${
              tab === t ? "bg-[#ff7000] text-[#17342b]" : "border border-[#d8e3d9] bg-white text-[#385549] hover:border-[#ff7000]"
            }`}
          >
            {t === "Admin Guide" && <LifeBuoy size={14} />}
            {t}
          </button>
        ))}
      </div>

      <AdminCard className="p-5 md:p-7">
        {tab === "Admin Guide" && <GuideAccordion entries={ADMIN_ENTRIES} />}
        {tab === "Customer Guide" && <GuideAccordion entries={CUSTOMER_ENTRIES} />}

        {tab === "Emails & Notifications" && (
          <div className="space-y-4 text-sm leading-6 text-[#45554c]">
            <p>
              Every automatic email is controlled by a toggle under <strong>Settings → Notifications</strong>, and is
              additionally skipped if that customer has switched off their own email notifications in their account
              settings. Here&apos;s exactly what triggers each one:
            </p>
            <div className="overflow-x-auto rounded-xl border border-[#e0e9e0]">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#f8faf6] text-xs font-black uppercase tracking-wide text-[#65756c]">
                    <th className="px-4 py-3">What happens</th>
                    <th className="px-4 py-3">Who gets emailed</th>
                    <th className="px-4 py-3">Controlled by</th>
                  </tr>
                </thead>
                <tbody>
                  {EMAIL_ROWS.map((row, i) => (
                    <tr key={i} className="border-t border-[#e0e9e0] align-top">
                      <td className="px-4 py-3">{row.when}</td>
                      <td className="px-4 py-3">{row.who}</td>
                      <td className="px-4 py-3">{row.toggle}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              On the admin side, a separate set of toggles controls which events generate an <strong>email to all admin
              accounts</strong> (in-app alerts for admins are always on): new booking request, quick booking lead, customer
              reschedule request, appointment cancellation, payment received, service completed, and new customer
              registration.
            </p>
            <p className="rounded-xl border border-[#ffd9b3] bg-[#fff4e9] px-4 py-3 font-semibold text-[#9a4b00]">
              Direct answer to the common question: yes — marking any invoice as paid, by any payment method including Cash,
              sends the customer a payment receipt email, as long as the &quot;Payment Received&quot; (customer) toggle is on
              and that customer hasn&apos;t personally opted out of emails.
            </p>
          </div>
        )}

        {tab === "Settings Explained" && (
          <div className="space-y-4 text-sm leading-6 text-[#45554c]">
            <p>
              <strong>Workshop Profile</strong> — business name, logo, phone, landline, email, address, website, and
              description. Shown across the site and on invoices.
            </p>
            <p>
              <strong>Bank Details</strong> — the account name, BSB, and account number shown on customer invoices, so
              customers know where to send a bank transfer.
            </p>
            <p>
              <strong>Working Hours</strong> — which days the workshop is open and its hours each day. This directly
              controls which time slots customers can book, and what the &quot;Open now / Closed&quot; indicator shows.
            </p>
            <p className="font-bold text-[#193229]">Appointment Settings</p>
            <Bullets
              items={[
                "Admin approval — when on, every new booking sits as pending until an admin approves it. When off, bookings confirm themselves the moment they're made.",
                "Appointment slots — the fixed time-of-day slots customers choose from (e.g. Morning, Midday, Afternoon); these can be renamed, re-timed, added, or disabled.",
                "Admin-initiated reschedules are always instant; customer reschedule requests always need admin approval — this isn't adjustable."
              ]}
            />
            <p className="font-bold text-[#193229]">Notifications (two tabs)</p>
            <Bullets
              items={[
                "Customer Notifications — one row per customer email type, each with its own Email checkbox and In-App checkbox, so an admin can keep in-app alerts on for a customer while turning off a specific email.",
                "Admin Notifications — one row per admin-facing event, each with an Email checkbox (in-app is always on). This decides which events page every admin's inbox versus just showing up on the dashboard bell."
              ]}
            />
          </div>
        )}
      </AdminCard>
    </>
  );
}

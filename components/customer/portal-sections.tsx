"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import {
  Bell,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Download,
  Edit3,
  Eye,
  FileText,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Star,
  Tag,
  UserRound,
  Wrench
} from "lucide-react";
import type { AccountSection } from "@/lib/customer/mock-data";
import { useWorkshopBranding } from "@/components/providers/workshop-branding-context";
import { useNotifications } from "@/components/providers/notifications-context";
import type { PublicOffer } from "@/lib/offers/dal";
import { PortalCard, PortalSectionHeading, PortalShell } from "@/components/customer/portal-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { InvoiceTable } from "@/components/customer/invoice-table";
import { AppointmentsPage as RedesignedAppointmentsPage } from "@/components/customer/appointments-page";
import { updateProfile, updateSettings, changePassword } from "@/app/actions/profile";
import { compressImage } from "@/lib/vehicles/compress-image";
import { VehiclesPage } from "@/components/customer/vehicle-manager";
import type { VehicleRecord } from "@/lib/vehicles/dal";
import { useBookingModal } from "@/components/providers/booking-modal-context";
import type { CustomerAppointmentRecord } from "@/lib/appointments/dal";
import type { InvoiceRecord } from "@/lib/invoices/dal";
import type { ReviewRecord } from "@/lib/reviews/dal";
import { ReviewModal } from "@/components/customer/review-modal";
import { deleteReview } from "@/app/actions/reviews";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

type ProfileData = {
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  preferred_contact: string;
  created_at: string;
  avatarUrl?: string | null;
};

type SettingsData = {
  email_notifications: boolean;
  sms_notifications: boolean;
  appointment_reminders: boolean;
  marketing_offers: boolean;
};

function memberSince(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { month: "long", year: "numeric" });
}

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#173329] transition hover:-translate-y-0.5 hover:bg-[#e05e00]";
const secondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d7e1da] bg-white/55 px-4 text-sm font-bold text-[#385549] transition hover:border-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]";

function PageFrame({
  section,
  title,
  eyebrow,
  description,
  children
}: {
  section: AccountSection;
  title: string;
  eyebrow: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <PortalShell activeSection={section} title={title} eyebrow={eyebrow}>
      <PortalSectionHeading eyebrow={eyebrow} title={title} description={description} />
      {children}
    </PortalShell>
  );
}
function Status({ value }: { value: string }) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-[11px] font-bold ${value === "Paid" || value === "Completed" || value === "Published" ? "bg-[#e1f2e5] text-[#378258]" : value === "Cancelled" || value === "Outstanding" ? "bg-[#f9e4e0] text-[#b4574a]" : "bg-[rgba(255,112,0,0.1)] text-[#ff7000]"}`}
    >
      {value}
    </span>
  );
}
function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-1 text-[#ff7000]">
      {[1, 2, 3, 4, 5].map((item) => (
        <Star key={item} size={16} fill={item <= rating ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

export function PortalSectionPage({
  section,
  profile,
  settings,
  vehicles,
  offers,
  appointments,
  invoices,
  reviews,
  focusAppointmentId,
  focusAction,
  appointmentsTab,
  focusInvoiceId
}: {
  section: Exclude<AccountSection, "dashboard">;
  profile?: ProfileData;
  settings?: SettingsData;
  vehicles?: VehicleRecord[];
  offers?: PublicOffer[];
  appointments?: CustomerAppointmentRecord[];
  invoices?: InvoiceRecord[];
  reviews?: ReviewRecord[];
  focusAppointmentId?: string;
  focusAction?: string;
  appointmentsTab?: string;
  focusInvoiceId?: string;
}) {
  if (section === "appointments")
    return (
      <RedesignedAppointmentsPage
        appointments={appointments ?? []}
        focusAppointmentId={focusAppointmentId}
        focusAction={focusAction}
        initialTab={appointmentsTab}
      />
    );
  if (section === "vehicles") return <VehiclesPage vehicles={vehicles ?? []} appointments={appointments ?? []} />;
  if (section === "invoices") return <InvoiceTable invoices={invoices ?? []} focusInvoiceId={focusInvoiceId} />;
  if (section === "reviews") return <ReviewsPage reviews={reviews ?? []} />;
  if (section === "offers") return <OffersPage offers={offers ?? []} />;
  if (section === "notifications") return <NotificationsPage />;
  if (section === "profile" && profile)
    return <ProfilePage profile={profile} vehicles={vehicles ?? []} appointments={appointments ?? []} />;
  if (section === "settings" && settings) return <SettingsPage settings={settings} />;
  return <HelpPage />;
}

function reviewStatusLabel(status: string) {
  return status === "PENDING"
    ? "Pending"
    : status === "PUBLISHED"
      ? "Published"
      : status === "HIDDEN"
        ? "Not shown"
        : "Not approved";
}

function ReviewsPage({ reviews }: { reviews: ReviewRecord[] }) {
  const [editing, setEditing] = useState<ReviewRecord | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  return (
    <PageFrame
      section="reviews"
      title="My reviews"
      eyebrow="Your feedback"
      description="Your experience helps us keep raising the standard of care for every driver."
    >
      <div className="mb-6 flex justify-end">
        <Link href="/account/appointments" className={buttonClass}>
          <Star size={17} /> Leave a review
        </Link>
      </div>
      {reviews.length === 0 ? (
        <PortalCard className="p-10 text-center">
          <p className="text-lg font-bold text-[#193229]">No reviews yet</p>
          <p className="mt-2 text-sm text-[#65756c]">Reviews you leave on completed appointments will appear here.</p>
        </PortalCard>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {reviews.map((review: ReviewRecord) => (
            <PortalCard key={review.id} className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold tracking-[0.14em] text-[#ff7000] uppercase">
                    {new Date(review.created_at).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  <h3 className="mt-2 text-xl font-bold">{review.service?.title ?? "Service"}</h3>
                  {review.vehicle && (
                    <p className="mt-1 text-sm text-[#728077]">
                      {review.vehicle.make} {review.vehicle.model}
                    </p>
                  )}
                </div>
                <Status value={reviewStatusLabel(review.status)} />
              </div>
              <div className="mt-5">
                <Stars rating={review.rating} />
              </div>
              <p className="mt-5 text-[15px] leading-7 text-[#52645c]">&quot;{review.review_text}&quot;</p>
              {review.status === "REJECTED" && review.admin_notes && (
                <p className="mt-3 text-sm font-semibold text-[#b4574a]">Reason: {review.admin_notes}</p>
              )}
              {review.status === "PENDING" && (
                <div className="mt-5 flex gap-4">
                  <button onClick={() => setEditing(review)} className="text-sm font-bold text-[#ff7000]">
                    Edit review <ChevronRight size={15} className="inline" />
                  </button>
                  <button onClick={() => setDeletingId(review.id)} className="text-sm font-bold text-[#b4574a]">
                    Delete
                  </button>
                </div>
              )}
            </PortalCard>
          ))}
        </div>
      )}

      {editing && (
        <ReviewModal
          mode="edit"
          reviewId={editing.id}
          initialRating={editing.rating}
          initialText={editing.review_text}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!deletingId}
        title="Delete this review?"
        message="This can't be undone."
        confirmLabel="Delete"
        danger
        onCancel={() => setDeletingId(null)}
        onConfirm={() => {
          if (!deletingId) return;
          const fd = new FormData();
          fd.set("reviewId", deletingId);
          setDeletingId(null);
          startTransition(() => {
            deleteReview(undefined, fd);
          });
        }}
      />
    </PageFrame>
  );
}

function OffersPage({ offers }: { offers: PublicOffer[] }) {
  const bookingModal = useBookingModal();
  const { name } = useWorkshopBranding();

  return (
    <PageFrame
      section="offers"
      title="Offers for you"
      eyebrow={`${name} rewards`}
      description="Thoughtful service offers for the vehicles and journeys you have ahead."
    >
      {offers.length === 0 ? (
        <PortalCard className="flex flex-col items-center gap-3 p-12 text-center">
          <Tag size={28} className="text-[#ff7000]" />
          <p className="text-base font-bold">No offers right now</p>
          <p className="max-w-sm text-sm text-[#65756c]">Check back soon for new service offers.</p>
        </PortalCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          {offers.map((offer) => (
            <PortalCard key={offer.title} className="group overflow-hidden">
              <div className="relative h-52 overflow-hidden bg-[#e4eee9]">
                {offer.image ? (
                  <Image
                    src={offer.image}
                    alt={offer.title}
                    fill
                    sizes="(min-width: 1280px) 33vw, 100vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-[#10251b]/90 via-transparent to-transparent" />
                <span className="absolute top-5 left-5 rounded-full bg-[#ff7000] px-3 py-1 text-xs font-black text-[#193229]">
                  Member offer
                </span>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold">{offer.title}</h3>
                <p className="mt-3 text-[15px] leading-6 text-[#62736a]">{offer.description}</p>
                <div className="mt-5 flex items-center justify-between border-t border-[#e4ebe5] pt-4 text-xs">
                  <span className="font-semibold text-[#78867e]">
                    Valid {offer.validFrom} &ndash; {offer.validTo}
                  </span>
                  {offer.code ? <span className="font-black text-[#ff7000]">{offer.code}</span> : null}
                </div>
                <button
                  onClick={() => bookingModal.open({ initialNote: `Offer: ${offer.title}${offer.code ? ` (${offer.code})` : ""}` })}
                  className={`${buttonClass} mt-5 w-full`}
                >
                  Book this offer <ChevronRight size={16} />
                </button>
              </div>
            </PortalCard>
          ))}
        </div>
      )}
    </PageFrame>
  );
}

function NotificationsPage() {
  const { notifications, markRead, markAllRead } = useNotifications();
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(notifications.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = notifications.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <PageFrame
      section="notifications"
      title="Notifications"
      eyebrow="Stay informed"
      description="Appointment reminders, service updates, offers, and important account messages in one place."
    >
      <div className="mb-5 flex justify-end">
        <button onClick={markAllRead} className={secondaryClass}>
          <Check size={16} /> Mark all as read
        </button>
      </div>
      {notifications.length === 0 ? (
        <PortalCard className="flex flex-col items-center gap-3 p-12 text-center">
          <Bell size={28} className="text-[#ff7000]" />
          <p className="text-base font-bold">No notifications yet</p>
          <p className="max-w-sm text-sm text-[#65756c]">We&apos;ll let you know here when there&apos;s something new.</p>
        </PortalCard>
      ) : (
        <PortalCard className="overflow-hidden">
          {paged.map((item) => (
            <div key={item.id} className={`flex gap-4 border-b border-[#e4ebe5] p-5 last:border-0 ${!item.is_read ? "bg-[#fffaf0]" : ""}`}>
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${!item.is_read ? "bg-[rgba(255,112,0,0.12)] text-[#ff7000]" : "bg-[#edf3ee] text-[#61806c]"}`}
              >
                {item.category === "Appointments" ? (
                  <CalendarDays size={19} />
                ) : item.category === "Offers" ? (
                  <Tag size={19} />
                ) : item.category === "Invoices" ? (
                  <FileText size={19} />
                ) : (
                  <Bell size={19} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold">{item.title}</h3>
                  {!item.is_read && <span className="h-2 w-2 rounded-full bg-[#ff7000]" />}
                </div>
                <p className="mt-1 text-[15px] leading-6 text-[#65756c]">{item.message}</p>
                <p className="mt-2 text-xs font-semibold text-[#8a968f]">
                  {item.category} &middot;{" "}
                  {new Date(item.created_at).toLocaleString("en-AU", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit"
                  })}
                </p>
              </div>
              {!item.is_read && (
                <button onClick={() => markRead(item.id)} className="shrink-0 self-start text-xs font-bold text-[#ff7000]">
                  Mark read
                </button>
              )}
            </div>
          ))}
          <Pagination page={currentPage} totalItems={notifications.length} onChange={setPage} />
        </PortalCard>
      )}
    </PageFrame>
  );
}

function ProfilePage({
  profile,
  vehicles,
  appointments
}: {
  profile: ProfileData;
  vehicles: VehicleRecord[];
  appointments: CustomerAppointmentRecord[];
}) {
  const [state, formAction, pending] = useActionState(updateProfile, undefined);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(profile.avatarUrl ?? null);
  const [compressing, setCompressing] = useState(false);
  const compressedAvatarRef = useRef<File | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const since = memberSince(profile.created_at);
  const completedCount = appointments.filter((a) => a.status === "COMPLETED").length;

  async function handleAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImage(file, 512);
      compressedAvatarRef.current = compressed;
      setAvatarPreview(URL.createObjectURL(compressed));
    } catch {
      compressedAvatarRef.current = file;
      setAvatarPreview(URL.createObjectURL(file));
    } finally {
      setCompressing(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (compressedAvatarRef.current) formData.set("avatar", compressedAvatarRef.current);
    startTransition(() => formAction(formData));
  }

  return (
    <PageFrame
      section="profile"
      title="My profile"
      eyebrow="Your details"
      description="Keep your contact details and communication preferences up to date."
    >
      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <PortalCard className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="mt-0">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4ebe5] pb-6">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#ff7000] bg-[#e4eee9] text-xl font-black text-[#193229]"
                      aria-label="Change profile picture"
                    >
                      {avatarPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element -- may be a transient blob: preview, not eligible for next/image optimization
                        <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                      ) : (
                        initials
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      aria-label="Upload profile picture"
                      className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#ff7000] text-white shadow"
                    >
                      <Camera size={13} />
                    </button>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">{profile.name}</h3>
                    <p className="mt-1 text-sm text-[#75837b]">Customer since {since}</p>
                    {compressing ? <p className="mt-1 text-xs font-semibold text-[#ff7000]">Preparing image...</p> : null}
                  </div>
                </div>
              </div>
              <div className="mt-7">
                {state?.error ? (
                  <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">
                    {state.error}
                  </p>
                ) : null}
                {state?.success ? (
                  <p className="mb-5 rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
                    Profile updated.
                  </p>
                ) : null}
                <div className="grid gap-6 sm:grid-cols-2">
                  <label className="text-sm font-bold">
                    Full name
                    <input
                      name="name"
                      defaultValue={profile.name}
                      required
                      minLength={2}
                      className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none focus:border-[#ff7000]"
                    />
                  </label>
                  <label className="text-sm font-bold">
                    Email address <span className="font-normal text-[#89968e]">(can&apos;t be changed)</span>
                    <input
                      type="email"
                      defaultValue={profile.email}
                      disabled
                      className="mt-2 w-full cursor-not-allowed rounded-xl border border-[#dce6de] bg-[#eef1ee] px-4 py-3.5 text-sm font-normal text-[#75837b] outline-none"
                    />
                  </label>
                  <label className="text-sm font-bold">
                    Phone number
                    <input
                      name="phone"
                      defaultValue={profile.phone ?? ""}
                      className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none focus:border-[#ff7000]"
                    />
                  </label>
                  <label className="text-sm font-bold">
                    Preferred contact
                    <select
                      name="preferredContact"
                      defaultValue={profile.preferred_contact}
                      className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none"
                    >
                      <option>Email</option>
                      <option>Phone</option>
                      <option>SMS</option>
                    </select>
                  </label>
                  <label className="text-sm font-bold sm:col-span-2">
                    Address
                    <input
                      name="address"
                      defaultValue={profile.address ?? ""}
                      className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none focus:border-[#ff7000]"
                    />
                  </label>
                </div>
                <button type="submit" disabled={pending || compressing} className={`${buttonClass} mt-7 disabled:opacity-60`}>
                  <Save size={16} /> {pending ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </PortalCard>
          <ChangePasswordCard />
        </div>
        <PortalCard className="p-6">
          <p className="text-xs font-black tracking-[0.16em] text-[#ff7000] uppercase">Account overview</p>
          <div className="mt-6 grid grid-cols-2 gap-3">
            {[
              ["Customer since", since],
              ["Appointments", String(appointments.length)],
              ["Vehicles", String(vehicles.length)],
              ["Services completed", String(completedCount)]
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-2xl bg-[#f5f8f4] p-4">
                <p className="text-xs text-[#75837b]">{label}</p>
                <p className={`mt-2 leading-tight font-black ${label === "Customer since" ? "text-lg" : "text-2xl"}`}>
                  {label === "Customer since" ? (
                    <>
                      {value.split(" ")[0]}
                      <br />
                      {value.split(" ")[1]}
                    </>
                  ) : (
                    value
                  )}
                </p>
              </div>
            ))}
          </div>
        </PortalCard>
      </div>
    </PageFrame>
  );
}

function ChangePasswordCard() {
  const [state, formAction, pending] = useActionState(changePassword, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <PortalCard className="p-6 sm:p-8">
      <div className="flex items-center gap-3 border-b border-[#e4ebe5] pb-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[rgba(255,112,0,0.1)] text-[#ff7000]">
          <Lock size={19} />
        </span>
        <div>
          <h3 className="text-lg font-bold">Change password</h3>
          <p className="mt-1 text-sm text-[#75837b]">Use a strong password you don&apos;t use elsewhere.</p>
        </div>
      </div>
      <form ref={formRef} onSubmit={handleSubmit} className="mt-7">
        {state?.error ? (
          <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
        ) : null}
        {state?.success ? (
          <p className="mb-5 rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Password updated.
          </p>
        ) : null}
        <div className="grid gap-6">
          <label className="text-sm font-bold">
            Current password
            <input
              type="password"
              name="currentPassword"
              required
              autoComplete="current-password"
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="text-sm font-bold">
              New password
              <input
                type="password"
                name="newPassword"
                required
                minLength={8}
                autoComplete="new-password"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Confirm new password
              <input
                type="password"
                name="confirmPassword"
                required
                minLength={8}
                autoComplete="new-password"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3.5 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
          </div>
        </div>
        <button type="submit" disabled={pending} className={`${buttonClass} mt-7 disabled:opacity-60`}>
          <KeyRound size={16} /> {pending ? "Updating..." : "Update password"}
        </button>
      </form>
    </PortalCard>
  );
}

const SETTINGS_TOGGLES: { key: keyof SettingsData; label: string }[] = [
  { key: "email_notifications", label: "Email notifications" },
  { key: "appointment_reminders", label: "Appointment reminders" },
  { key: "marketing_offers", label: "Marketing and offers" }
];

function SettingsPage({ settings }: { settings: SettingsData }) {
  const [state, formAction, pending] = useActionState(updateSettings, undefined);
  const [values, setValues] = useState(settings);
  const [baseline, setBaseline] = useState(settings);
  const [handledState, setHandledState] = useState(state);
  const { name } = useWorkshopBranding();

  if (state !== handledState) {
    setHandledState(state);
    if (state?.success) setBaseline(values);
  }

  const dirty = SETTINGS_TOGGLES.some(({ key }) => values[key] !== baseline[key]);

  function handleSave() {
    const formData = new FormData();
    SETTINGS_TOGGLES.forEach(({ key }) => {
      if (values[key]) formData.set(key, "on");
    });
    startTransition(() => formAction(formData));
  }

  return (
    <PageFrame section="settings" title="Settings" eyebrow="Portal preferences" description={`Choose how ${name} keeps you informed.`}>
      <div className="grid gap-6 lg:grid-cols-2">
        <PortalCard className="p-6">
          <h3 className="text-xl font-bold">Notification preferences</h3>
          <p className="mt-2 text-sm leading-6 text-[#65756c]">Stay close to the updates that matter, and quiet the ones that do not.</p>
          <div>
            {state?.error ? (
              <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
            ) : null}
            {state?.success ? (
              <p className="mt-5 rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
                Settings saved.
              </p>
            ) : null}
            <div className="mt-6 divide-y divide-[#e4ebe5]">
              {SETTINGS_TOGGLES.map(({ key, label }) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-5">
                  <span>
                    <span className="block text-base font-bold">{label}</span>
                    <span className="mt-1 block text-sm text-[#75837b]">
                      Receive {label.toLowerCase()} from {name}.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={values[key]}
                    onChange={(event) => setValues((prev) => ({ ...prev, [key]: event.target.checked }))}
                    className="peer sr-only"
                  />
                  <span className="relative h-7 w-12 rounded-full bg-[#cbd8cf] peer-checked:bg-[#ff7000] after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow-sm after:transition peer-checked:after:translate-x-5" />
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={pending || !dirty}
              className={`${buttonClass} mt-6 disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Save size={16} /> {pending ? "Saving..." : "Save preferences"}
            </button>
          </div>
        </PortalCard>
        <PortalCard className="p-6">
          <h3 className="text-xl font-bold">Privacy and account</h3>
          <div className="mt-6 space-y-3">
            <a href="/api/account/export" className={`${secondaryClass} w-full justify-between`}>
              Download my information <Download size={17} />
            </a>
            <Link href="/account/help" className={`${secondaryClass} w-full justify-between text-[#b4574a]`}>
              Request account support <ChevronRight size={17} />
            </Link>
          </div>
        </PortalCard>
      </div>
    </PageFrame>
  );
}

function HelpPage() {
  const { name, phone, landline, email, address, hours } = useWorkshopBranding();
  return (
    <PageFrame
      section="help"
      title="Help & support"
      eyebrow="We are here for you"
      description={`Find quick answers or contact the ${name} team about your next visit.`}
    >
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <PortalCard className="p-6">
          <h3 className="text-xl font-bold">Contact support</h3>
          <div className="mt-5 space-y-3">
            <a href={`tel:${phone}`} className={`${secondaryClass} w-full justify-start`}>
              <Phone size={17} /> {phone}
            </a>
            {landline && (
              <a href={`tel:${landline}`} className={`${secondaryClass} w-full justify-start`}>
                <Phone size={17} /> {landline}
              </a>
            )}
            <a href={`mailto:${email}`} className={`${secondaryClass} w-full justify-start`}>
              <Mail size={17} /> {email}
            </a>
            <div style={{ alignItems: "flex-start" }} className={`${secondaryClass} w-full justify-start py-3 text-left leading-5`}>
              <Clock3 size={17} className="mt-0.5 shrink-0" /> <span>{hours}</span>
            </div>
          </div>
          <div className="mt-6 flex gap-3 rounded-2xl bg-[rgba(255,112,0,0.08)] p-4 text-sm leading-6 text-[#6d5a29]">
            <MapPin size={18} className="mt-1 shrink-0 text-[#ff7000]" /> {address}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`tel:${phone}`} className={buttonClass}>
              Call us
            </a>
            <a href={`mailto:${email}`} className={secondaryClass}>
              Email support
            </a>
          </div>
        </PortalCard>
        <PortalCard className="p-6">
          <h3 className="text-xl font-bold">Common questions</h3>
          <div className="mt-5 divide-y divide-[#e4ebe5]">
            {[
              "How do I reschedule an appointment?",
              "What should I bring to my service?",
              "How are payments handled?",
              "Can I add another vehicle?"
            ].map((question) => (
              <details key={question} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold">
                  {question}
                  <ChevronRight size={17} className="transition group-open:rotate-90" />
                </summary>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#65756c]">
                  Our support team can help with this. Contact us by phone or email and we will guide you through the next step.
                </p>
              </details>
            ))}
          </div>
        </PortalCard>
      </div>
    </PageFrame>
  );
}

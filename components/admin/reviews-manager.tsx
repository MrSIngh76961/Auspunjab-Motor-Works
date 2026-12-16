"use client";

import { startTransition, useState } from "react";
import { Car, Star, User, Wrench } from "lucide-react";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { Pagination, PAGE_SIZE } from "@/components/ui/pagination";
import { Modal } from "@/components/ui/modal";
import { approveReview, rejectReview, unpublishReview, republishReview } from "@/app/actions/reviews-admin";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { ReviewRecord } from "@/lib/reviews/dal";

const TABS = ["All", "Pending", "Published", "Hidden", "Rejected"] as const;
type Tab = (typeof TABS)[number];

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-xs font-black text-[#17342b] transition hover:-translate-y-0.5 hover:bg-[#e05e00] disabled:opacity-60";
const secondaryClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-4 text-xs font-bold text-[#385549] transition hover:border-[#ff7000] disabled:opacity-60";
const dangerClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#e8b9b3] bg-white px-4 text-xs font-bold text-[#b24f43] transition hover:bg-[#faeeec] disabled:opacity-60";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex text-[#ff7000]">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={15} className={n <= rating ? "fill-current" : ""} />
      ))}
    </span>
  );
}

function matchesTab(tab: Tab, status: string) {
  if (tab === "All") return true;
  return tab.toUpperCase() === status;
}

export function ReviewsManager({
  title,
  description,
  navTitle,
  reviews
}: {
  title: string;
  description: string;
  navTitle: string;
  reviews: ReviewRecord[];
}) {
  const currentUser = useCurrentUser();
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "reviews", "update");

  const [tab, setTab] = useState<Tab>("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ReviewRecord | null>(null);

  const q = search.trim().toLowerCase();

  const published = reviews.filter((r) => r.status === "PUBLISHED");
  const avgRating = published.length ? published.reduce((sum, r) => sum + r.rating, 0) / published.length : 0;
  const counts = Object.fromEntries(TABS.map((t) => [t, reviews.filter((r) => matchesTab(t, r.status)).length])) as Record<Tab, number>;
  const filtered = reviews.filter(
    (r) => matchesTab(tab, r.status) && (q === "" || (r.customer?.name ?? "").toLowerCase().includes(q))
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function changeTab(t: Tab) {
    setTab(t);
    setPage(1);
  }

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <AdminCard className="p-5">
          <span className="text-sm text-[#718177]">Average rating</span>
          <p className="mt-2 flex items-center gap-2 text-3xl font-black">
            {avgRating.toFixed(1)} <Star className="fill-[#ff7000] text-[#ff7000]" size={23} />
          </p>
        </AdminCard>
        <AdminCard className="p-5">
          <span className="text-sm text-[#718177]">Published reviews</span>
          <p className="mt-2 text-3xl font-black">{published.length}</p>
        </AdminCard>
        <AdminCard className="p-5">
          <span className="text-sm text-[#718177]">Pending moderation</span>
          <p className="mt-2 text-3xl font-black text-[#ff7000]">{counts.Pending}</p>
        </AdminCard>
      </div>

      <div className="mb-4">
        <input
          placeholder="Search by customer name"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
        />
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => changeTab(t)}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === t ? "bg-[#193b2e] text-[var(--gold)]" : "bg-white text-[#62766b] hover:bg-[rgba(255,112,0,0.1)]"}`}
          >
            {t}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-black ${tab === t ? "bg-[var(--gold)]/20 text-[var(--gold)]" : "bg-[#e2ebe3] text-[#62766b]"}`}
            >
              {counts[t]}
            </span>
          </button>
        ))}
      </div>

      <AdminCard className="overflow-hidden">
        <div className="divide-y divide-[#e5ece5]">
          {paged.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-[#65776c]">No reviews in this view.</p>
          ) : (
            paged.map((review) => (
              <div key={review.id} className="flex flex-wrap items-center gap-5 p-5">
                <div className="min-w-40 flex-1">
                  <p className="font-bold">{review.customer?.name ?? "Unknown"}</p>
                  <p className="mt-1 text-xs text-[#718177]">
                    {review.service?.title ?? "Service"} &middot; {formatDate(review.created_at)}
                  </p>
                </div>
                <Stars rating={review.rating} />
                <p className="max-w-xl flex-[2] truncate text-sm leading-6 text-[#5d7165]">{review.review_text}</p>
                <Status value={review.status} />
                {canUpdate && (
                  <button onClick={() => setSelected(review)} className="text-xs font-bold text-[#ff7000]">
                    Manage
                  </button>
                )}
              </div>
            ))
          )}
        </div>
        <Pagination page={currentPage} totalItems={filtered.length} onChange={setPage} />
      </AdminCard>

      {selected && <ReviewDetailModal review={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

function ReviewDetailModal({ review, onClose }: { review: ReviewRecord; onClose: () => void }) {
  const [pending, setPending] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  function approve() {
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("reviewId", review.id);
    startTransition(async () => {
      const result = await approveReview(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone("Review approved and published.");
    });
  }

  function reject() {
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("reviewId", review.id);
    fd.set("reason", reason);
    startTransition(async () => {
      const result = await rejectReview(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone("Review rejected.");
    });
  }

  function unpublish() {
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("reviewId", review.id);
    startTransition(async () => {
      const result = await unpublishReview(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone("Review unpublished — it no longer shows on the site.");
    });
  }

  function republish() {
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.set("reviewId", review.id);
    startTransition(async () => {
      const result = await republishReview(undefined, fd);
      setPending(false);
      if (result?.error) setError(result.error);
      else setDone("Review published again.");
    });
  }

  return (
    <Modal open onClose={onClose} title="Manage review">
      {done ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">{done}</p>
          <button onClick={onClose} className={`${buttonClass} w-full`}>
            Done
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
          <div className="rounded-xl border border-[#e0e9e0] bg-[#f8faf6] p-4 text-sm">
            <p className="flex items-center gap-2 font-bold text-[#193229]">
              <User size={15} /> {review.customer?.name ?? "Unknown"}
            </p>
            {review.service && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Wrench size={13} /> {review.service.title}
              </p>
            )}
            {review.vehicle && (
              <p className="mt-1 flex items-center gap-2 text-[#65756c]">
                <Car size={13} /> {review.vehicle.make} {review.vehicle.model}
              </p>
            )}
            <div className="mt-3">
              <Stars rating={review.rating} />
            </div>
            <p className="mt-3 text-[#193229]">{review.review_text}</p>
            <div className="mt-3">
              <Status value={review.status} />
            </div>
            {review.admin_notes && <p className="mt-2 text-xs text-[#b24f43]">Reason: {review.admin_notes}</p>}
          </div>

          {review.status === "PUBLISHED" && (
            <div className="flex flex-wrap gap-3">
              <button onClick={unpublish} disabled={pending} className={dangerClass}>
                {pending ? "Unpublishing..." : "Unpublish"}
              </button>
              <p className="w-full text-xs text-[#65776c]">Hides it from the website. You can publish it again anytime from here.</p>
            </div>
          )}

          {review.status === "HIDDEN" && (
            <div className="flex flex-wrap gap-3">
              <button onClick={republish} disabled={pending} className={buttonClass}>
                {pending ? "Publishing..." : "Publish again"}
              </button>
              <p className="w-full text-xs text-[#65776c]">Currently hidden from the website.</p>
            </div>
          )}

          {review.status === "PENDING" &&
            (rejecting ? (
              <div className="space-y-3">
                <textarea
                  placeholder="Reason (optional)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm outline-none focus:border-[#ff7000]"
                />
                <div className="flex gap-3">
                  <button onClick={() => setRejecting(false)} className={secondaryClass}>
                    Back
                  </button>
                  <button onClick={reject} disabled={pending} className={`${dangerClass} flex-1`}>
                    {pending ? "Rejecting..." : "Confirm reject"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                <button onClick={approve} disabled={pending} className={buttonClass}>
                  {pending ? "Approving..." : "Approve & publish"}
                </button>
                <button onClick={() => setRejecting(true)} disabled={pending} className={dangerClass}>
                  Reject
                </button>
              </div>
            ))}
        </div>
      )}
    </Modal>
  );
}

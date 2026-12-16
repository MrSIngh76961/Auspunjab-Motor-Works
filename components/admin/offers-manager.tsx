"use client";

import Image from "next/image";
import { Plus, Tag } from "lucide-react";
import { startTransition, useActionState, useRef, useState } from "react";
import { AdminCard } from "@/components/admin/admin-shell";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { Modal } from "@/components/ui/modal";
import { addOffer, duplicateOffer, updateOffer, type OfferFormState } from "@/app/actions/offers";
import { compressImage } from "@/lib/vehicles/compress-image";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { AdminOfferRecord } from "@/lib/offers/dal";

const OFFERS_PAGE_SIZE = 10;

function fmtDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

export function OffersManager({
  title,
  description,
  navTitle,
  offers
}: {
  title: string;
  description: string;
  navTitle: string;
  offers: AdminOfferRecord[];
}) {
  const currentUser = useCurrentUser();
  const canCreate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "offers", "create");
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "offers", "update");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminOfferRecord | null>(null);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(OFFERS_PAGE_SIZE);

  const q = search.trim().toLowerCase();
  const filtered = offers.filter(
    (o) =>
      q === "" ||
      o.title.toLowerCase().includes(q) ||
      o.description.toLowerCase().includes(q) ||
      o.discount_label.toLowerCase().includes(q) ||
      (o.code ?? "").toLowerCase().includes(q) ||
      o.displayStatus.toLowerCase().includes(q)
  );
  const shown = filtered.slice(0, visible);

  return (
    <>
      <SectionTitle
        eyebrow={navTitle}
        title={title}
        action={
          canCreate ? (
            <button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#17342b]"
            >
              <Plus size={17} /> Create offer
            </button>
          ) : undefined
        }
      />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      {offers.length === 0 ? (
        <AdminCard className="flex flex-col items-center gap-3 p-12 text-center">
          <Tag size={32} className="text-[#ff7000]" />
          <p className="text-base font-bold">No offers yet</p>
          <p className="max-w-sm text-sm text-[#65776c]">Create your first promotion for customers to see in their portal.</p>
        </AdminCard>
      ) : (
        <>
          <div className="mb-6">
            <input
              placeholder="Search by title, code, discount or status"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisible(OFFERS_PAGE_SIZE);
              }}
              className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
            />
          </div>

          {shown.length === 0 ? (
            <AdminCard className="p-10 text-center text-sm text-[#65776c]">No offers match &ldquo;{search.trim()}&rdquo;.</AdminCard>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {shown.map((offer) => (
            <AdminCard key={offer.id} className="group overflow-hidden">
              <div className="relative h-48 bg-[#e4eee9]">
                {offer.imageUrl ? (
                  <Image
                    src={offer.imageUrl}
                    alt={offer.title}
                    fill
                    sizes="33vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-[#10251b]/90 to-transparent" />
                <span className="absolute top-4 left-4 rounded-full bg-[#ff7000] px-3 py-1 text-xs font-black">{offer.discount_label}</span>
                <div className="absolute bottom-4 left-4 text-white">
                  <h3 className="text-xl font-bold">{offer.title}</h3>
                  <p className="mt-1 text-xs text-white/70">
                    {fmtDate(offer.valid_from)} &ndash; {fmtDate(offer.valid_to)}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between p-5">
                <Status value={offer.displayStatus} />
                <div className="flex gap-2">
                  {canUpdate && (
                    <button
                      onClick={() => {
                        setEditing(offer);
                        setFormOpen(true);
                      }}
                      className="text-xs font-bold text-[#ff7000]"
                    >
                      Edit
                    </button>
                  )}
                  {canCreate && <DuplicateButton offerId={offer.id} />}
                </div>
              </div>
            </AdminCard>
              ))}
            </div>
          )}

          {visible < filtered.length && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setVisible((v) => v + OFFERS_PAGE_SIZE)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-5 text-sm font-bold text-[#385549] transition hover:border-[#ff7000]"
              >
                Load more ({filtered.length - visible} more)
              </button>
            </div>
          )}
        </>
      )}

      {formOpen && <OfferFormModal onClose={() => setFormOpen(false)} offer={editing} />}
    </>
  );
}

function DuplicateButton({ offerId }: { offerId: string }) {
  const [, formAction, pending] = useActionState(duplicateOffer, undefined);
  return (
    <button
      disabled={pending}
      onClick={() => {
        const fd = new FormData();
        fd.set("id", offerId);
        startTransition(() => formAction(fd));
      }}
      className="text-xs font-bold text-[#718177] disabled:opacity-40"
    >
      {pending ? "Duplicating..." : "Duplicate"}
    </button>
  );
}

function OfferFormModal({ onClose, offer }: { onClose: () => void; offer: AdminOfferRecord | null }) {
  const action = offer ? updateOffer : addOffer;
  const [state, formAction, pending] = useActionState<OfferFormState, FormData>(action, undefined);
  const [imagePreview, setImagePreview] = useState<string | null>(offer?.imageUrl ?? null);
  const [compressing, setCompressing] = useState(false);
  const compressedFileRef = useRef<File | null>(null);
  const [validFrom, setValidFrom] = useState(offer?.valid_from ?? "");
  const [validTo, setValidTo] = useState(offer?.valid_to ?? "");
  const rangeInvalid = Boolean(validFrom && validTo && validFrom > validTo);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImage(file);
      compressedFileRef.current = compressed;
      setImagePreview(URL.createObjectURL(compressed));
    } catch {
      compressedFileRef.current = file;
      setImagePreview(URL.createObjectURL(file));
    } finally {
      setCompressing(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (offer) formData.set("id", offer.id);
    if (compressedFileRef.current) formData.set("image", compressedFileRef.current);
    startTransition(() => formAction(formData));
  }

  return (
    <Modal open onClose={onClose} title={offer ? "Edit offer" : "Create offer"}>
      {state?.success ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Offer {offer ? "updated" : "created"}.
          </p>
          <button onClick={onClose} className="w-full rounded-xl bg-[#ff7000] px-4 py-3 text-sm font-black text-[#17342b]">
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {state?.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
          ) : null}

          <label className="block text-sm font-bold">
            Title
            <input
              name="title"
              required
              defaultValue={offer?.title}
              placeholder="Winter Service Special"
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          <label className="block text-sm font-bold">
            Description
            <textarea
              name="description"
              required
              rows={3}
              defaultValue={offer?.description}
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Discount label
              <input
                name="discountLabel"
                required
                defaultValue={offer?.discount_label}
                placeholder="15% OFF"
                className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Promo code <span className="font-normal text-[#89968e]">(optional)</span>
              <input
                name="code"
                defaultValue={offer?.code ?? ""}
                placeholder="WINTER25"
                className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Valid from
              <input
                name="validFrom"
                type="date"
                required
                value={validFrom}
                max={validTo || undefined}
                onChange={(e) => setValidFrom(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Valid to
              <input
                name="validTo"
                type="date"
                required
                value={validTo}
                min={validFrom || undefined}
                onChange={(e) => setValidTo(e.target.value)}
                className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
          </div>
          {rangeInvalid && (
            <p className="-mt-1 text-xs font-semibold text-red-600">Valid from must be on or before Valid to.</p>
          )}

          <label className="block text-sm font-bold">
            Status
            <select
              name="status"
              defaultValue={offer?.status ?? "Active"}
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none"
            >
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </label>

          <label className="block text-sm font-bold">
            Offer photo
            <input
              type="file"
              accept="image/*"
              required={!offer}
              onChange={handleFileChange}
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          {imagePreview && (
            // eslint-disable-next-line @next/next/no-img-element -- transient blob: preview, not eligible for next/image optimization
            <img src={imagePreview} alt="Preview" className="h-40 w-full rounded-xl border border-[#d8e3d9] object-cover" />
          )}

          <button
            type="submit"
            disabled={pending || compressing || rangeInvalid}
            className="w-full rounded-xl bg-[#ff7000] px-4 py-3 text-sm font-black text-[#17342b] disabled:opacity-60"
          >
            {compressing ? "Preparing image..." : pending ? "Saving..." : offer ? "Save changes" : "Create offer"}
          </button>
        </form>
      )}
    </Modal>
  );
}

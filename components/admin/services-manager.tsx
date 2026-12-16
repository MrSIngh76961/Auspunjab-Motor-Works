"use client";

import Image from "next/image";
import { Plus } from "lucide-react";
import { startTransition, useActionState, useRef, useState } from "react";
import { AdminCard } from "@/components/admin/admin-shell";
import { SectionTitle, Status } from "@/components/admin/admin-pages";
import { Modal } from "@/components/ui/modal";
import { addService, toggleServiceStatus, updateService, type ServiceFormState } from "@/app/actions/services";
import { compressImage } from "@/lib/vehicles/compress-image";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { AdminServiceRecord } from "@/lib/services/dal";

const SERVICES_PAGE_SIZE = 10;

export function ServicesManager({
  title,
  description,
  navTitle,
  services
}: {
  title: string;
  description: string;
  navTitle: string;
  services: AdminServiceRecord[];
}) {
  const currentUser = useCurrentUser();
  const canCreate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "services", "create");
  const canUpdate = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "services", "update");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminServiceRecord | null>(null);
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(SERVICES_PAGE_SIZE);

  const q = search.trim().toLowerCase();
  const filtered = services.filter(
    (s) =>
      q === "" ||
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      (s.category ?? "").toLowerCase().includes(q)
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
              <Plus size={17} /> Add service
            </button>
          ) : undefined
        }
      />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="mb-6">
        <input
          placeholder="Search by title, category or description"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setVisible(SERVICES_PAGE_SIZE);
          }}
          className="min-h-12 w-full max-w-lg rounded-xl border border-[#d7e2d8] bg-white px-4 text-base outline-none focus:border-[#ff7000]"
        />
      </div>

      {shown.length === 0 ? (
        <AdminCard className="p-10 text-center text-sm text-[#65776c]">
          {services.length === 0 ? "No services yet." : `No services match "${search.trim()}".`}
        </AdminCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {shown.map((service) => (
          <AdminCard key={service.id} className="overflow-hidden">
            <div className="flex gap-5 p-5">
              <div className="relative h-28 w-32 shrink-0 overflow-hidden rounded-xl bg-[#e4eee9]">
                {service.imageUrl ? <Image src={service.imageUrl} alt={service.title} fill sizes="128px" className="object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold">{service.title}</h3>
                  <Status value={service.status} />
                </div>
                <p className="mt-2 text-sm leading-6 text-[#65776c]">{service.description}</p>
                <div className="mt-3 flex gap-4 text-xs font-bold text-[#ff7000]">
                  <span>${service.price_from}+</span>
                  <span>{service.duration}</span>
                </div>
              </div>
            </div>
            {canUpdate && (
              <div className="flex justify-end gap-2 border-t border-[#e5ece5] p-4">
                <button
                  onClick={() => {
                    setEditing(service);
                    setFormOpen(true);
                  }}
                  className="rounded-lg border border-[#d8e3d9] px-3 py-2 text-xs font-bold"
                >
                  Edit
                </button>
                <ToggleStatusButton serviceId={service.id} status={service.status} />
              </div>
            )}
          </AdminCard>
          ))}
        </div>
      )}

      {visible < filtered.length && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisible((v) => v + SERVICES_PAGE_SIZE)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d8e3d9] bg-white px-5 text-sm font-bold text-[#385549] transition hover:border-[#ff7000]"
          >
            Load more ({filtered.length - visible} more)
          </button>
        </div>
      )}

      {formOpen && <ServiceFormModal onClose={() => setFormOpen(false)} service={editing} />}
    </>
  );
}

function ToggleStatusButton({ serviceId, status }: { serviceId: string; status: string }) {
  const [, formAction, pending] = useActionState(toggleServiceStatus, undefined);
  return (
    <button
      disabled={pending}
      className="rounded-lg border border-[#d8e3d9] px-3 py-2 text-xs font-bold disabled:opacity-60"
      onClick={() => {
        const fd = new FormData();
        fd.set("id", serviceId);
        startTransition(() => formAction(fd));
      }}
    >
      {pending ? "Updating..." : status === "Active" ? "Deactivate" : "Activate"}
    </button>
  );
}

function ServiceFormModal({ onClose, service }: { onClose: () => void; service: AdminServiceRecord | null }) {
  const action = service ? updateService : addService;
  const [state, formAction, pending] = useActionState<ServiceFormState, FormData>(action, undefined);
  const [imagePreview, setImagePreview] = useState<string | null>(service?.imageUrl ?? null);
  const [compressing, setCompressing] = useState(false);
  const compressedFileRef = useRef<File | null>(null);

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
    if (service) formData.set("id", service.id);
    if (compressedFileRef.current) formData.set("image", compressedFileRef.current);
    startTransition(() => formAction(formData));
  }

  return (
    <Modal open onClose={onClose} title={service ? "Edit service" : "Add service"}>
      {state?.success ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Service {service ? "updated" : "added"}.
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
              defaultValue={service?.title}
              placeholder="Logbook Service"
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          <label className="block text-sm font-bold">
            Category
            <input
              name="category"
              required
              defaultValue={service?.category}
              placeholder="Maintenance"
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          <label className="block text-sm font-bold">
            Description
            <textarea
              name="description"
              required
              rows={3}
              defaultValue={service?.description}
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Starting price ($)
              <input
                name="priceFrom"
                type="number"
                min={0}
                required
                defaultValue={service?.price_from}
                placeholder="189"
                className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Duration
              <input
                name="duration"
                required
                defaultValue={service?.duration}
                placeholder="90-120 min"
                className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
          </div>

          <label className="block text-sm font-bold">
            Inclusions <span className="font-normal text-[#89968e]">(comma separated)</span>
            <input
              name="inclusions"
              required
              defaultValue={service?.inclusions.join(", ")}
              placeholder="Oil and filter change, Safety inspection"
              className="mt-2 w-full rounded-xl border border-[#d8e3d9] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>

          <label className="block text-sm font-bold">
            Service photo
            <input
              type="file"
              accept="image/*"
              required={!service}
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
            disabled={pending || compressing}
            className="w-full rounded-xl bg-[#ff7000] px-4 py-3 text-sm font-black text-[#17342b] disabled:opacity-60"
          >
            {compressing ? "Preparing image..." : pending ? "Saving..." : service ? "Save changes" : "Add service"}
          </button>
        </form>
      )}
    </Modal>
  );
}

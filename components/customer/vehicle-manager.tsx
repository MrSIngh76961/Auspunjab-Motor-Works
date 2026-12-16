"use client";

import Image from "next/image";
import { startTransition, useActionState, useRef, useState } from "react";
import { CarFront, Edit3, Plus, Star, Trash2, Wrench } from "lucide-react";
import type { VehicleRecord } from "@/lib/vehicles/dal";
import type { CustomerAppointmentRecord } from "@/lib/appointments/dal";
import { addVehicle, deleteVehicle, setPrimaryVehicle, updateVehicle, type VehicleFormState } from "@/app/actions/vehicles";
import { compressImage } from "@/lib/vehicles/compress-image";
import { PortalCard, PortalSectionHeading, PortalShell } from "@/components/customer/portal-shell";
import { Modal } from "@/components/ui/modal";

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff7000] px-4 text-sm font-black text-[#173329] transition hover:-translate-y-0.5 hover:bg-[#e05e00]";
const secondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#d7e1da] bg-white/55 px-4 text-sm font-bold text-[#385549] transition hover:border-[#ff7000] hover:bg-[rgba(255,112,0,0.08)]";
const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric", "LPG", "Other"];

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

export function VehiclesPage({ vehicles, appointments }: { vehicles: VehicleRecord[]; appointments: CustomerAppointmentRecord[] }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VehicleRecord | null>(null);
  const [deleting, setDeleting] = useState<VehicleRecord | null>(null);
  const [historyFor, setHistoryFor] = useState<VehicleRecord | null>(null);

  return (
    <PortalShell activeSection="vehicles" title="My vehicles" eyebrow="Your garage">
      <PortalSectionHeading
        eyebrow="Your garage"
        title="My vehicles"
        description="A clear home for the vehicles you trust us to care for."
      />
      <div className="mb-6 flex justify-end">
        <button
          className={buttonClass}
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus size={17} /> Add new vehicle
        </button>
      </div>

      {vehicles.length === 0 ? (
        <PortalCard className="flex flex-col items-center gap-3 p-12 text-center">
          <CarFront size={32} className="text-[#ff7000]" />
          <p className="text-base font-bold">No vehicles yet</p>
          <p className="max-w-sm text-sm text-[#65756c]">Add your first vehicle to start booking services for it.</p>
        </PortalCard>
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          {vehicles.map((vehicle) => (
            <PortalCard key={vehicle.id} className="group overflow-hidden">
              <div className="relative h-56 overflow-hidden bg-[#e4eee9]">
                {vehicle.imageUrl ? (
                  <Image
                    src={vehicle.imageUrl}
                    alt={`${vehicle.make} ${vehicle.model}`}
                    fill
                    sizes="(min-width: 1280px) 50vw, 100vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[#8fae9d]">
                    <CarFront size={48} />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#10251b]/85 via-transparent to-transparent" />
                <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between text-white">
                  <div>
                    <p className="text-xs font-bold tracking-[0.16em] text-[var(--gold)] uppercase">
                      {vehicle.year ?? "—"} · {vehicle.fuel_type}
                    </p>
                    <h3 className="mt-1 text-2xl font-bold">
                      {vehicle.make} {vehicle.model}
                    </h3>
                  </div>
                  {vehicle.is_primary && (
                    <span className="rounded-full bg-[#ff7000] px-3 py-1.5 text-xs font-black text-[#193229]">Primary vehicle</span>
                  )}
                </div>
              </div>
              <div className="grid gap-4 p-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-bold tracking-[0.1em] text-[#89968e] uppercase">Registration</p>
                  <p className="mt-2 text-base font-bold">{vehicle.registration_number}</p>
                </div>
                <div>
                  <p className="text-xs font-bold tracking-[0.1em] text-[#89968e] uppercase">Mileage</p>
                  <p className="mt-2 text-base font-bold">
                    {vehicle.odometer_reading != null ? `${vehicle.odometer_reading.toLocaleString()} km` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold tracking-[0.1em] text-[#89968e] uppercase">Fuel type</p>
                  <p className="mt-2 text-base font-bold">{vehicle.fuel_type}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-[#e4ebe5] p-5">
                <button className={secondaryClass} onClick={() => setHistoryFor(vehicle)}>
                  <Wrench size={16} /> Service history
                </button>
                <button
                  className={secondaryClass}
                  onClick={() => {
                    setEditing(vehicle);
                    setFormOpen(true);
                  }}
                >
                  <Edit3 size={16} /> Edit vehicle
                </button>
                {!vehicle.is_primary && <SetPrimaryButton vehicleId={vehicle.id} />}
                <button
                  className="ml-auto rounded-xl px-4 text-sm font-bold text-[#b4574a] hover:bg-[#fae8e5]"
                  onClick={() => setDeleting(vehicle)}
                >
                  <Trash2 size={16} className="mr-1 inline" /> Remove
                </button>
              </div>
            </PortalCard>
          ))}
        </div>
      )}

      {formOpen && <VehicleFormModal onClose={() => setFormOpen(false)} vehicle={editing} />}
      {deleting && <DeleteVehicleModal vehicle={deleting} onClose={() => setDeleting(null)} />}
      {historyFor && (
        <ServiceHistoryModal
          vehicle={historyFor}
          appointments={appointments.filter(
            (a) => a.status === "COMPLETED" && a.vehicle?.registration_number === historyFor.registration_number
          )}
          onClose={() => setHistoryFor(null)}
        />
      )}
    </PortalShell>
  );
}

function ServiceHistoryModal({
  vehicle,
  appointments,
  onClose
}: {
  vehicle: VehicleRecord;
  appointments: CustomerAppointmentRecord[];
  onClose: () => void;
}) {
  return (
    <Modal open onClose={onClose} title={`Service history — ${vehicle.make} ${vehicle.model}`}>
      {appointments.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Wrench size={28} className="text-[#ff7000]" />
          <p className="text-sm font-bold text-[#193229]">No completed services yet</p>
          <p className="max-w-sm text-sm text-[#65756c]">Completed appointments for this vehicle will show up here.</p>
        </div>
      ) : (
        <div className="max-h-96 space-y-3 overflow-y-auto">
          {appointments.map((appointment) => (
            <div key={appointment.id} className="rounded-xl border border-[#e0e9e1] bg-[#f8faf7] p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-bold text-[#193229]">{appointment.service?.title ?? "Service"}</p>
                <p className="shrink-0 text-xs font-bold text-[#ff7000]">{formatDate(appointment.appointment_date)}</p>
              </div>
              {appointment.service?.priceFrom != null && (
                <p className="mt-1 text-xs text-[#728077]">From ${appointment.service.priceFrom.toFixed(2)}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function SetPrimaryButton({ vehicleId }: { vehicleId: string }) {
  const [, formAction, pending] = useActionState(setPrimaryVehicle, undefined);
  return (
    <button
      className={secondaryClass}
      disabled={pending}
      onClick={() => {
        const fd = new FormData();
        fd.set("id", vehicleId);
        startTransition(() => formAction(fd));
      }}
    >
      <Star size={16} /> {pending ? "Setting..." : "Set as primary"}
    </button>
  );
}

function VehicleFormModal({ onClose, vehicle }: { onClose: () => void; vehicle: VehicleRecord | null }) {
  const action = vehicle ? updateVehicle : addVehicle;
  const [state, formAction, pending] = useActionState<VehicleFormState, FormData>(action, undefined);
  const [imagePreview, setImagePreview] = useState<string | null>(vehicle?.imageUrl ?? null);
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
      // Compression is a nice-to-have; fall back to the original file rather than blocking the upload.
      compressedFileRef.current = file;
      setImagePreview(URL.createObjectURL(file));
    } finally {
      setCompressing(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (vehicle) formData.set("id", vehicle.id);
    if (compressedFileRef.current) formData.set("image", compressedFileRef.current);
    startTransition(() => formAction(formData));
  }

  return (
    <Modal open onClose={onClose} title={vehicle ? "Edit vehicle" : "Add new vehicle"}>
      {state?.success ? (
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            Vehicle {vehicle ? "updated" : "added"}.
          </p>
          <button className={`${buttonClass} w-full`} onClick={onClose}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {state?.error ? (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold">
              Make
              <input
                name="make"
                required
                defaultValue={vehicle?.make}
                placeholder="Toyota"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Model
              <input
                name="model"
                required
                defaultValue={vehicle?.model}
                placeholder="Camry"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Year
              <input
                name="year"
                type="number"
                required
                defaultValue={vehicle?.year ?? undefined}
                placeholder="2022"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Registration number
              <input
                name="registrationNumber"
                required
                defaultValue={vehicle?.registration_number}
                placeholder="ABC-123"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              VIN <span className="font-normal text-[#89968e]">(optional)</span>
              <input
                name="vin"
                defaultValue={vehicle?.vin ?? ""}
                placeholder="17-character VIN"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
            <label className="text-sm font-bold">
              Fuel type
              <select
                name="fuelType"
                defaultValue={vehicle?.fuel_type ?? "Petrol"}
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none"
              >
                {FUEL_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold sm:col-span-2">
              Odometer reading (km) <span className="font-normal text-[#89968e]">(optional)</span>
              <input
                name="odometerReading"
                type="number"
                min={0}
                defaultValue={vehicle?.odometer_reading ?? ""}
                placeholder="35000"
                className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
              />
            </label>
          </div>

          <label className="block text-sm font-bold">
            Vehicle photo{vehicle ? <span className="font-normal text-[#89968e]"> (keep existing if unchanged)</span> : null}
            <input
              type="file"
              accept="image/*"
              required={!vehicle}
              onChange={handleFileChange}
              className="mt-2 w-full rounded-xl border border-[#dce6de] bg-white/60 px-4 py-3 text-sm font-normal outline-none focus:border-[#ff7000]"
            />
          </label>
          {imagePreview && (
            // eslint-disable-next-line @next/next/no-img-element -- transient blob: preview, not eligible for next/image optimization
            <img src={imagePreview} alt="Preview" className="h-40 w-full rounded-xl border border-[#dce6de] object-cover" />
          )}

          <button type="submit" disabled={pending || compressing} className={`${buttonClass} w-full disabled:opacity-60`}>
            {compressing ? "Preparing image..." : pending ? "Saving..." : vehicle ? "Save changes" : "Add vehicle"}
          </button>
        </form>
      )}
    </Modal>
  );
}

function DeleteVehicleModal({ vehicle, onClose }: { vehicle: VehicleRecord; onClose: () => void }) {
  const [state, formAction, pending] = useActionState<VehicleFormState, FormData>(deleteVehicle, undefined);

  if (state?.success) {
    return (
      <Modal open onClose={onClose} title="Vehicle removed">
        <div className="space-y-5">
          <p className="rounded-xl border border-[#bfe3cb] bg-[#eafaf0] px-4 py-3 text-sm font-semibold text-[#2f8a55]">
            {vehicle.make} {vehicle.model} has been removed.
          </p>
          <button className={`${buttonClass} w-full`} onClick={onClose}>
            Close
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title="Remove vehicle?">
      <div className="space-y-5">
        <p className="text-sm leading-6 text-[#52645c]">
          This will permanently remove{" "}
          <strong>
            {vehicle.make} {vehicle.model}
          </strong>{" "}
          ({vehicle.registration_number}) from your garage.
        </p>
        {state?.error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{state.error}</p>
        ) : null}
        <div className="flex gap-3">
          <button className={`${secondaryClass} flex-1`} onClick={onClose}>
            Cancel
          </button>
          <button
            className="flex-1 rounded-xl bg-[#b4574a] px-4 py-3 text-sm font-black text-white transition hover:bg-[#9c4a3f] disabled:opacity-60"
            disabled={pending}
            onClick={() => {
              const fd = new FormData();
              fd.set("id", vehicle.id);
              startTransition(() => formAction(fd));
            }}
          >
            {pending ? "Removing..." : "Remove vehicle"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

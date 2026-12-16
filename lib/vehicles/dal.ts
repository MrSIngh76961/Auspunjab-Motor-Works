import "server-only";
import { cache } from "react";
import { verifySession } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";

export const VEHICLE_IMAGE_BUCKET = "vehicle-images";

export type VehicleRecord = {
  id: string;
  make: string;
  model: string;
  year: number | null;
  registration_number: string;
  vin: string | null;
  fuel_type: string;
  odometer_reading: number | null;
  is_primary: boolean;
  image_path: string | null;
  imageUrl: string | null;
};

export const getMyVehicles = cache(async (): Promise<VehicleRecord[]> => {
  const session = await verifySession();
  const supabase = createServiceClient();

  const { data } = await supabase
    .from("vehicles")
    .select("id, make, model, year, registration_number, vin, fuel_type, odometer_reading, is_primary, image_path")
    .eq("customer_id", session.userId)
    .is("deleted_at", null)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true });

  return (data ?? []).map((vehicle) => ({
    ...vehicle,
    imageUrl: vehicle.image_path ? supabase.storage.from(VEHICLE_IMAGE_BUCKET).getPublicUrl(vehicle.image_path).data.publicUrl : null
  }));
});

export type AdminVehicleRecord = VehicleRecord & {
  owner: { name: string; phone: string | null } | null;
  lastServiceDate: string | null;
};

export const getAllVehiclesAdmin = cache(async (): Promise<AdminVehicleRecord[]> => {
  const supabase = createServiceClient();

  const [{ data: vehicles }, { data: appointments }] = await Promise.all([
    supabase
      .from("vehicles")
      .select(
        "id, make, model, year, registration_number, vin, fuel_type, odometer_reading, is_primary, image_path, customer_id, users(name, phone)"
      )
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase.from("appointments").select("vehicle_id, status, appointment_date").eq("status", "COMPLETED")
  ]);

  const lastServiceByVehicle = new Map<string, string>();
  for (const a of appointments ?? []) {
    const current = lastServiceByVehicle.get(a.vehicle_id);
    if (!current || a.appointment_date > current) lastServiceByVehicle.set(a.vehicle_id, a.appointment_date);
  }

  return (vehicles ?? []).map((vehicle) => {
    const row = vehicle as unknown as typeof vehicle & { users: { name: string; phone: string | null } | null };
    return {
      id: row.id,
      make: row.make,
      model: row.model,
      year: row.year,
      registration_number: row.registration_number,
      vin: row.vin,
      fuel_type: row.fuel_type,
      odometer_reading: row.odometer_reading,
      is_primary: row.is_primary,
      image_path: row.image_path,
      imageUrl: row.image_path ? supabase.storage.from(VEHICLE_IMAGE_BUCKET).getPublicUrl(row.image_path).data.publicUrl : null,
      owner: row.users,
      lastServiceDate: lastServiceByVehicle.get(row.id) ?? null
    };
  });
});

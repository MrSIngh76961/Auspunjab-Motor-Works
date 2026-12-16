"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession, assertAccountActive } from "@/lib/auth/dal";
import { createServiceClient } from "@/lib/supabase/server";
import { VEHICLE_IMAGE_BUCKET } from "@/lib/vehicles/dal";
import { normalizeRego } from "@/lib/vehicles/rego";

export type VehicleFormState = { error?: string; success?: boolean } | undefined;

const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric", "LPG", "Other"];

function readFields(formData: FormData) {
  return {
    make: String(formData.get("make") ?? "").trim(),
    model: String(formData.get("model") ?? "").trim(),
    year: Number(formData.get("year")),
    registrationNumber: normalizeRego(String(formData.get("registrationNumber") ?? "")),
    vin: String(formData.get("vin") ?? "").trim(),
    fuelType: String(formData.get("fuelType") ?? "Petrol"),
    odometer: formData.get("odometerReading") ? Number(formData.get("odometerReading")) : null
  };
}

function validate(fields: ReturnType<typeof readFields>): string | null {
  if (fields.make.length < 1) return "Enter the vehicle make.";
  if (fields.model.length < 1) return "Enter the vehicle model.";
  if (!Number.isInteger(fields.year) || fields.year < 1950 || fields.year > new Date().getFullYear() + 1) return "Enter a valid year.";
  if (fields.registrationNumber.length < 2) return "Enter the registration number.";
  if (!FUEL_TYPES.includes(fields.fuelType)) return "Choose a valid fuel type.";
  if (fields.odometer !== null && (!Number.isFinite(fields.odometer) || fields.odometer < 0)) return "Enter a valid odometer reading.";
  return null;
}

async function uploadVehicleImage(supabase: ReturnType<typeof createServiceClient>, userId: string, file: File) {
  const path = `${userId}/${randomUUID()}.jpg`;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage.from(VEHICLE_IMAGE_BUCKET).upload(path, arrayBuffer, {
    contentType: file.type || "image/jpeg",
    upsert: false
  });
  if (error) throw error;
  return path;
}

export async function addVehicle(_state: VehicleFormState, formData: FormData): Promise<VehicleFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);
  const fields = readFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  const supabase = createServiceClient();

  const { data: existingRego } = await supabase
    .from("vehicles")
    .select("id")
    .eq("registration_number", fields.registrationNumber)
    .is("deleted_at", null)
    .maybeSingle();
  if (existingRego) return { error: "A vehicle with this registration number already exists." };

  const imageFile = formData.get("image");
  if (!(imageFile instanceof File) || imageFile.size === 0) return { error: "Add a photo of the vehicle." };

  let imagePath: string;
  try {
    imagePath = await uploadVehicleImage(supabase, session.userId, imageFile);
  } catch {
    return { error: "Could not upload the vehicle image. Please try again." };
  }

  const { count } = await supabase
    .from("vehicles")
    .select("id", { count: "exact", head: true })
    .eq("customer_id", session.userId)
    .is("deleted_at", null);
  const isFirstVehicle = (count ?? 0) === 0;

  const { error } = await supabase.from("vehicles").insert({
    customer_id: session.userId,
    make: fields.make,
    model: fields.model,
    year: fields.year,
    registration_number: fields.registrationNumber,
    vin: fields.vin || null,
    fuel_type: fields.fuelType,
    odometer_reading: fields.odometer,
    is_primary: isFirstVehicle,
    image_path: imagePath
  });

  if (error) return { error: "Could not add the vehicle. Please try again." };

  revalidatePath("/account/vehicles");
  revalidatePath("/account");
  return { success: true };
}

export async function updateVehicle(_state: VehicleFormState, formData: FormData): Promise<VehicleFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);
  const vehicleId = String(formData.get("id") ?? "");
  if (!vehicleId) return { error: "Missing vehicle." };

  const fields = readFields(formData);
  const validationError = validate(fields);
  if (validationError) return { error: validationError };

  const supabase = createServiceClient();

  const { data: existing } = await supabase
    .from("vehicles")
    .select("id, customer_id, image_path")
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing || existing.customer_id !== session.userId) return { error: "Vehicle not found." };

  const { data: existingRego } = await supabase
    .from("vehicles")
    .select("id")
    .eq("registration_number", fields.registrationNumber)
    .is("deleted_at", null)
    .neq("id", vehicleId)
    .maybeSingle();
  if (existingRego) return { error: "A vehicle with this registration number already exists." };

  let imagePath = existing.image_path as string | null;
  const imageFile = formData.get("image");
  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      const newPath = await uploadVehicleImage(supabase, session.userId, imageFile);
      if (imagePath) await supabase.storage.from(VEHICLE_IMAGE_BUCKET).remove([imagePath]);
      imagePath = newPath;
    } catch {
      return { error: "Could not upload the vehicle image. Please try again." };
    }
  }

  const { error } = await supabase
    .from("vehicles")
    .update({
      make: fields.make,
      model: fields.model,
      year: fields.year,
      registration_number: fields.registrationNumber,
      vin: fields.vin || null,
      fuel_type: fields.fuelType,
      odometer_reading: fields.odometer,
      image_path: imagePath
    })
    .eq("id", vehicleId);

  if (error) return { error: "Could not update the vehicle. Please try again." };

  revalidatePath("/account/vehicles");
  revalidatePath("/account");
  return { success: true };
}

export async function deleteVehicle(_state: VehicleFormState, formData: FormData): Promise<VehicleFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);
  const vehicleId = String(formData.get("id") ?? "");
  if (!vehicleId) return { error: "Missing vehicle." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase
    .from("vehicles")
    .select("id, customer_id, is_primary")
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing || existing.customer_id !== session.userId) return { error: "Vehicle not found." };

  // Soft delete only: appointments, invoices, and service history keep referencing this
  // vehicle row, they just stop seeing it in the customer's active garage/booking lists.
  const { error } = await supabase.from("vehicles").update({ deleted_at: new Date().toISOString(), is_primary: false }).eq("id", vehicleId);
  if (error) return { error: "Could not remove the vehicle. Please try again." };

  if (existing.is_primary) {
    const { data: remaining } = await supabase
      .from("vehicles")
      .select("id")
      .eq("customer_id", session.userId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (remaining) await supabase.from("vehicles").update({ is_primary: true }).eq("id", remaining.id);
  }

  revalidatePath("/account/vehicles");
  revalidatePath("/account");
  return { success: true };
}

export async function setPrimaryVehicle(_state: VehicleFormState, formData: FormData): Promise<VehicleFormState> {
  const session = await verifySession();
  await assertAccountActive(session.userId);
  const vehicleId = String(formData.get("id") ?? "");
  if (!vehicleId) return { error: "Missing vehicle." };

  const supabase = createServiceClient();

  const { data: existing } = await supabase
    .from("vehicles")
    .select("id, customer_id")
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .maybeSingle();
  if (!existing || existing.customer_id !== session.userId) return { error: "Vehicle not found." };

  await supabase.from("vehicles").update({ is_primary: false }).eq("customer_id", session.userId).is("deleted_at", null);
  const { error } = await supabase.from("vehicles").update({ is_primary: true }).eq("id", vehicleId);
  if (error) return { error: "Could not update primary vehicle." };

  revalidatePath("/account/vehicles");
  revalidatePath("/account");
  return { success: true };
}

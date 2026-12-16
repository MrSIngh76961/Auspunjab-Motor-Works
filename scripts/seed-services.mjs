import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set");

const supabase = createClient(url, key);
const BUCKET = "service-images";

const services = [
  {
    slug: "logbook-service",
    title: "Logbook Service",
    category: "Maintenance",
    description: "Manufacturer-aligned scheduled servicing with premium oils, filters, inspections, and digital service notes.",
    image: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc?auto=format&fit=crop&w=1400&q=80",
    priceFrom: 189,
    duration: "90-120 min",
    inclusions: ["Oil and filter change", "Safety inspection", "Fluid top-ups", "Service report"]
  },
  {
    slug: "diagnostics",
    title: "Advanced Diagnostics",
    category: "Inspection",
    description: "Dealer-level fault tracing for warning lights, sensor issues, performance concerns, and electrical systems.",
    image: "https://images.unsplash.com/photo-1581092334651-ddf26d9a09d0?auto=format&fit=crop&w=1400&q=80",
    priceFrom: 129,
    duration: "45-75 min",
    inclusions: ["Scan tool report", "Fault isolation", "Technician advice", "Repair estimate"]
  },
  {
    slug: "brake-service",
    title: "Brake Service",
    category: "Safety",
    description: "Brake pad, rotor, fluid, and performance checks completed with precision parts and road-test validation.",
    image: "https://images.unsplash.com/photo-1603386329225-868f9b1ee6c9?auto=format&fit=crop&w=1400&q=80",
    priceFrom: 165,
    duration: "75-120 min",
    inclusions: ["Pad inspection", "Rotor measurement", "Brake fluid check", "Road test"]
  },
  {
    slug: "air-conditioning",
    title: "Air Conditioning",
    category: "Comfort",
    description: "Climate system diagnosis, leak checks, cabin filter replacement, and re-gas preparation for all seasons.",
    image: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1400&q=80",
    priceFrom: 145,
    duration: "60-90 min",
    inclusions: ["System inspection", "Vent temperature test", "Leak check", "Cabin filter advice"]
  },
  {
    slug: "suspension-steering",
    title: "Suspension & Steering",
    category: "Ride Control",
    description: "Inspection and service for shocks, struts, steering response, road feel, and uneven tyre wear concerns.",
    image: "https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=1400&q=80",
    priceFrom: 155,
    duration: "60-100 min",
    inclusions: ["Suspension check", "Steering inspection", "Noise diagnosis", "Repair advice"]
  },
  {
    slug: "battery-service",
    title: "Battery Services",
    category: "Electrical",
    description: "Battery testing, charging system checks, terminal inspection, replacement advice, and electrical reliability support.",
    image:
      "https://images.unsplash.com/photo-1767990495521-95cceb571125?q=80&w=991&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    priceFrom: 89,
    duration: "30-45 min",
    inclusions: ["Battery test", "Alternator check", "Terminal clean", "Replacement quote"]
  }
];

for (const s of services) {
  const { data: existing } = await supabase.from("services").select("id").eq("slug", s.slug).maybeSingle();
  if (existing) {
    console.log(`skip (exists): ${s.slug}`);
    continue;
  }

  const res = await fetch(s.image);
  const arrayBuffer = await res.arrayBuffer();
  const path = `${s.slug}/${randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: "image/jpeg",
    upsert: false
  });
  if (uploadError) throw uploadError;

  const { error } = await supabase.from("services").insert({
    slug: s.slug,
    title: s.title,
    category: s.category,
    description: s.description,
    price_from: s.priceFrom,
    duration: s.duration,
    inclusions: s.inclusions,
    status: "Active",
    image_path: path
  });
  if (error) throw error;
  console.log(`seeded: ${s.slug}`);
}

console.log("done");

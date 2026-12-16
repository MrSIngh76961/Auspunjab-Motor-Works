import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set");

const supabase = createClient(url, key);
const BUCKET = "service-images";

const services = [
  {
    slug: "electrical-systems",
    title: "Electrical Systems",
    category: "Electrical",
    description: "Battery replacement, starter motor service, wiring diagnostics, alternator testing, and lighting system repairs.",
    image: "https://images.unsplash.com/photo-1632733711679-529326f6db12?q=80&w=1400&auto=format&fit=crop",
    priceFrom: 119,
    duration: "45-90 min",
    inclusions: ["Battery test", "Starter motor check", "Wiring diagnostics", "Alternator test", "Lighting check"]
  },
  {
    slug: "transmission-service",
    title: "Transmission Service",
    category: "Maintenance",
    description: "Fluid replacement, filter service, shift quality checks, transmission diagnostics, and leak repairs.",
    image: "https://images.unsplash.com/photo-1625047509168-a7026f36de04?q=80&w=1400&auto=format&fit=crop",
    priceFrom: 175,
    duration: "90-150 min",
    inclusions: ["Fluid replacement", "Filter service", "Shift quality check", "Transmission diagnostics", "Leak inspection"]
  },
  {
    slug: "general-repairs",
    title: "General Repairs",
    category: "Inspection",
    description: "Minor and major fixes, exhaust system service, cooling system repair, engine tuning, and custom modifications.",
    image: "https://images.unsplash.com/photo-1711386689622-1cda23e10217?q=80&w=1400&auto=format&fit=crop",
    priceFrom: 99,
    duration: "60-180 min",
    inclusions: ["Fault diagnosis", "Exhaust service", "Cooling system check", "Engine tuning", "Repair estimate"]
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

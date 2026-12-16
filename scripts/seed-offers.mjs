import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set");

const supabase = createClient(url, key);
const BUCKET = "offer-images";

const offers = [
  {
    title: "Winter Service Special",
    description: "A focused inspection of brakes, battery, tyres, and fluids before the colder months, plus 15% off the full service.",
    discountLabel: "15% OFF",
    code: "WINTER15",
    validUntil: "2026-09-30",
    status: "Active",
    image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=82"
  },
  {
    title: "Complimentary Safety Scan",
    description: "Book any major service and receive a complimentary digital safety scan with your workshop visit.",
    discountLabel: "FREE",
    code: "SAFETYSCAN",
    validUntil: "2026-10-31",
    status: "Active",
    image: "https://images.unsplash.com/photo-1625047509248-ec889cbff17f?auto=format&fit=crop&w=1000&q=82"
  },
  {
    title: "Battery Check Week",
    description: "A focused battery health check for returning customers, including terminal cleaning and a charging system test.",
    discountLabel: "$0 CHECK",
    code: null,
    validUntil: "2026-01-15",
    status: "Active",
    image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1000&q=82"
  }
];

for (const o of offers) {
  const { data: existing } = await supabase.from("offers").select("id").eq("title", o.title).maybeSingle();
  if (existing) {
    console.log(`skip (exists): ${o.title}`);
    continue;
  }

  const res = await fetch(o.image);
  const arrayBuffer = await res.arrayBuffer();
  const path = `${randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: "image/jpeg",
    upsert: false
  });
  if (uploadError) throw uploadError;

  const { error } = await supabase.from("offers").insert({
    title: o.title,
    description: o.description,
    discount_label: o.discountLabel,
    code: o.code,
    valid_until: o.validUntil,
    status: o.status,
    image_path: path
  });
  if (error) throw error;
  console.log(`seeded: ${o.title}`);
}

console.log("done");

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.argv[2];

if (!url || !key || !bucket) {
  console.error("Usage: SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY env set, node scripts/create-bucket.mjs <bucket-name>");
  process.exit(1);
}

const supabase = createClient(url, key);

const { data: existing } = await supabase.storage.getBucket(bucket);
if (existing) {
  console.log(`Bucket "${bucket}" already exists.`);
} else {
  const { error } = await supabase.storage.createBucket(bucket, {
    public: true,
    fileSizeLimit: "5MB",
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"]
  });
  if (error) throw error;
  console.log(`Bucket "${bucket}" created.`);
}

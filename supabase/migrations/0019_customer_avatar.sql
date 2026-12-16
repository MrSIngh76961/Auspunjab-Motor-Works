-- Customer profile picture storage path (public bucket "customer-avatars", created via
-- scripts/create-bucket.mjs, same pattern as vehicle-images/workshop-images).

alter table users add column if not exists avatar_path text;

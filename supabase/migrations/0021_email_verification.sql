-- Self-signup customers (email + password entered directly, not via guest-booking's
-- activation-link flow) must verify their email with a one-time code before they can log in.
-- Existing accounts and guest-booking accounts default to verified: guest-booking already
-- gates login on password_hash being set via its own activation link, so it doesn't need
-- this second check.
alter table users add column if not exists email_verified boolean not null default true;

create table if not exists email_otps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  attempts smallint not null default 0,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_otps_user_id_idx on email_otps (user_id);

alter table email_otps enable row level security;

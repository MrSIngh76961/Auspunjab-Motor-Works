-- Replace the flexible admin-generated time_slots model with 3 fixed daily slots.
-- No booked appointments reference the old table yet, safe to drop.
drop table if exists time_slots;

-- Admin can block one of the 3 fixed slots on a specific date (holiday, fully booked, etc).
-- Availability = not blocked AND no active appointment already occupies date+slot.
create table if not exists slot_blocks (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  slot_key text not null check (slot_key in ('morning', 'midday', 'afternoon')),
  reason text,
  created_at timestamptz not null default now(),
  unique (slot_date, slot_key)
);

create table if not exists appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references users(id) on delete cascade,
  vehicle_id uuid not null references vehicles(id),
  service_id uuid not null references services(id),
  appointment_date date not null,
  slot_key text not null check (slot_key in ('morning', 'midday', 'afternoon')),
  status text not null default 'PENDING_APPROVAL' check (status in (
    'PENDING_APPROVAL', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED',
    'REJECTED', 'CANCELLED', 'NO_SHOW', 'RESCHEDULE_REQUESTED'
  )),
  customer_notes text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists appointments_customer_id_idx on appointments (customer_id);
create index if not exists appointments_date_slot_idx on appointments (appointment_date, slot_key);
create index if not exists appointments_status_idx on appointments (status);

create table if not exists appointment_reschedule_history (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  previous_date date not null,
  previous_slot_key text not null,
  new_date date not null,
  new_slot_key text not null,
  changed_by_user_id uuid references users(id),
  changed_by_role text not null check (changed_by_role in ('admin', 'customer')),
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists reschedule_history_appointment_id_idx on appointment_reschedule_history (appointment_id);

create table if not exists quick_bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  service_hint text,
  preferred_date date,
  status text not null default 'New' check (status in ('New', 'Contacted', 'Converted', 'Closed')),
  admin_notes text,
  created_at timestamptz not null default now()
);

-- Guest bookings create a customer account without a usable password; the account is
-- activated via a one-time token (shown on the confirmation screen for now, emailed once
-- SMTP is available). A null password_hash means "not yet activated" and must be rejected
-- at login.
alter table users alter column password_hash drop not null;

create table if not exists account_activation_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists activation_tokens_user_id_idx on account_activation_tokens (user_id);

alter table slot_blocks enable row level security;
alter table appointments enable row level security;
alter table appointment_reschedule_history enable row level security;
alter table quick_bookings enable row level security;
alter table account_activation_tokens enable row level security;

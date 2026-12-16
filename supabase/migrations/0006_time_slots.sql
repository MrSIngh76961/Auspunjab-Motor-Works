create table if not exists time_slots (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  start_time time not null,
  end_time time not null,
  is_open boolean not null default true,
  is_booked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (slot_date, start_time)
);

create index if not exists time_slots_slot_date_idx on time_slots (slot_date);

alter table time_slots enable row level security;

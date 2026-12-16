create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references users(id) on delete cascade,
  make text not null,
  model text not null,
  year integer not null,
  registration_number text not null unique,
  vin text,
  fuel_type text not null default 'Petrol' check (fuel_type in ('Petrol', 'Diesel', 'Hybrid', 'Electric', 'LPG', 'Other')),
  odometer_reading integer,
  is_primary boolean not null default false,
  image_path text,
  created_at timestamptz not null default now()
);

create index if not exists vehicles_customer_id_idx on vehicles (customer_id);

alter table vehicles enable row level security;

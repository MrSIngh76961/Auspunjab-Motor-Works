create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references appointments(id),
  customer_id uuid not null references users(id),
  rating smallint not null check (rating between 1 and 5),
  review_text text not null,
  status text not null default 'PENDING' check (status in ('PENDING', 'PUBLISHED', 'REJECTED')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reviews_customer_id_idx on reviews (customer_id);
create index if not exists reviews_status_idx on reviews (status);

alter table reviews enable row level security;

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  description text not null,
  price_from integer not null,
  duration text not null,
  inclusions text[] not null default '{}',
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  image_path text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table services enable row level security;

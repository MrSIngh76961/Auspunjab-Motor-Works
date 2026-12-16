create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  discount_label text not null,
  code text,
  valid_until date not null,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  image_path text,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table offers enable row level security;

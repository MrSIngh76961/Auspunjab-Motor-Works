create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  category text not null default 'General',
  title text not null,
  message text not null,
  related_appointment_id uuid references appointments(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_id_created_at_idx on notifications (user_id, created_at desc);

alter table notifications enable row level security;

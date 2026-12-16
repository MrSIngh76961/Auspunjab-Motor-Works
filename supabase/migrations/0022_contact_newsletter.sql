-- Contact page "Send us a Message" form submissions.
create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  subject text not null,
  message text not null,
  status text not null default 'New' check (status in ('New', 'Read', 'Replied')),
  admin_notes text,
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_status_idx on contact_messages (status);

-- Footer newsletter signups.
create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table contact_messages enable row level security;
alter table newsletter_subscribers enable row level security;

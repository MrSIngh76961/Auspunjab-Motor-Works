-- Invoice = what's owed (auto-created when admin completes a service with the actual amount).
-- Transaction = an actual payment received, linked to the invoice it settles. Invoices never
-- "become" transactions -- they're separate records; a paid invoice just has a transaction
-- pointing at it and its own status flips to PAID.
create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references appointments(id),
  customer_id uuid not null references users(id),
  amount numeric(10, 2) not null,
  status text not null default 'OUTSTANDING' check (status in ('OUTSTANDING', 'PAID')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_customer_id_idx on invoices (customer_id);
create index if not exists invoices_status_idx on invoices (status);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id),
  amount numeric(10, 2) not null,
  payment_method text not null check (payment_method in ('Cash', 'EFTPOS', 'Card', 'Bank Transfer', 'Other')),
  created_at timestamptz not null default now()
);

create index if not exists transactions_invoice_id_idx on transactions (invoice_id);

alter table invoices enable row level security;
alter table transactions enable row level security;

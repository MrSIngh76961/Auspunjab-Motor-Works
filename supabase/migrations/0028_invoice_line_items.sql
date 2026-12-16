-- Manual invoices can now bill multiple services on one invoice. Each line item
-- keeps its own service reference and a snapshot of the title/amount at the time
-- it was billed, so the invoice stays accurate even if a service is later renamed
-- or deactivated. invoices.service_id/amount still hold the first line + total,
-- so every existing reader (lists, search, receipts) keeps working unchanged.
create table if not exists invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  service_id uuid references services(id),
  title text not null,
  amount numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

create index if not exists invoice_items_invoice_id_idx on invoice_items (invoice_id);

alter table invoice_items enable row level security;

-- A walk-in customer doesn't always have an email, and a vehicle's year isn't
-- always known at intake -- let the manual invoice form leave them blank.
alter table users alter column email drop not null;
alter table vehicles alter column year drop not null;

-- A manual invoice line item can now be a free-typed job/part instead of one
-- picked from the services catalog (invoice_items.service_id was already
-- nullable). Relax the invoice-level check so a manual invoice whose first
-- line is a custom entry doesn't need a catalog service_id either -- the
-- real per-line detail lives in invoice_items.
alter table invoices drop constraint if exists invoices_source_check;
alter table invoices add constraint invoices_source_check check (
  appointment_id is not null or vehicle_id is not null
);

-- Mechanic notes / recommendations, printed at the bottom of the invoice.
alter table invoices add column if not exists notes text;

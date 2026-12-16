-- Manual / walk-in invoices: admin bills a customer with no prior appointment.
-- appointment_id becomes optional; when absent, the invoice carries its own
-- vehicle + service references directly. The unique index on appointment_id
-- still holds (Postgres allows many NULLs), so appointment-based invoices stay 1:1.
alter table invoices alter column appointment_id drop not null;

alter table invoices add column if not exists vehicle_id uuid references vehicles(id);
alter table invoices add column if not exists service_id uuid references services(id);

alter table invoices drop constraint if exists invoices_source_check;
alter table invoices add constraint invoices_source_check check (
  appointment_id is not null
  or (vehicle_id is not null and service_id is not null)
);

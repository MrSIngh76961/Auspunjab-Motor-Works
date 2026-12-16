-- Adds per-type in-app toggles alongside the existing email toggles on notification_settings
-- (customer-facing), and a new admin_notification_settings singleton table for admin-facing
-- notifications. Admin in-app notifications are always on -- only the email side is toggleable.

alter table notification_settings
  add column if not exists booking_request_received_inapp boolean not null default true,
  add column if not exists appointment_confirmed_inapp boolean not null default true,
  add column if not exists appointment_rejected_inapp boolean not null default true,
  add column if not exists appointment_cancelled_inapp boolean not null default true,
  add column if not exists appointment_rescheduled_inapp boolean not null default true,
  add column if not exists service_completed_inapp boolean not null default true,
  add column if not exists invoice_generated_inapp boolean not null default true,
  add column if not exists payment_receipt_inapp boolean not null default true,
  add column if not exists account_activation_inapp boolean not null default true;

create table if not exists admin_notification_settings (
  id smallint primary key default 1 check (id = 1),
  new_booking_request boolean not null default true,
  quick_booking_lead boolean not null default true,
  customer_reschedule_request boolean not null default true,
  appointment_cancellation boolean not null default true,
  payment_received boolean not null default true,
  service_completed boolean not null default true,
  new_customer_registration boolean not null default true
);

insert into admin_notification_settings (id) values (1) on conflict (id) do nothing;

alter table admin_notification_settings enable row level security;

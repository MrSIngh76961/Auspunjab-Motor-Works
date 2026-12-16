-- 15-day overdue invoice reminder: tracks whether the one-time reminder email has
-- already gone out for an invoice, and adds its on/off toggles alongside every
-- other notification type. Admin side is in-app bell only (no email toggle) --
-- this reminder is a customer-facing nudge, not something admins need emailed to
-- themselves about.
alter table invoices add column if not exists reminder_sent_at timestamptz;

alter table notification_settings add column if not exists invoice_overdue_reminder boolean not null default true;
alter table notification_settings add column if not exists invoice_overdue_reminder_inapp boolean not null default true;

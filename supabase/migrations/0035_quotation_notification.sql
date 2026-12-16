-- Lets admins toggle email/in-app notifications for quotation creation separately
-- from invoice creation, same as every other notification key.
alter table notification_settings add column if not exists quotation_generated boolean not null default true;
alter table notification_settings add column if not exists quotation_generated_inapp boolean not null default true;

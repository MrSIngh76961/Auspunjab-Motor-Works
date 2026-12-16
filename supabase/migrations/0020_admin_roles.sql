-- Admin tiers: Super Admin, Workshop Manager, Service Staff (Service Staff not yet
-- implemented in app code -- listed here for completeness, not yet assignable).
alter table users add column if not exists admin_role text;

alter table users add constraint users_admin_role_value_check
  check (admin_role is null or admin_role in ('super_admin', 'workshop_manager', 'service_staff'));

-- Backfill first: existing admin accounts become Super Admin so access isn't lost.
update users set admin_role = 'super_admin' where role = 'admin' and admin_role is null;

-- Every admin must have a tier; only admins may have one. Added after the backfill so
-- existing rows already satisfy it.
alter table users add constraint users_admin_role_presence_check
  check ((role = 'admin' and admin_role is not null) or (role <> 'admin' and admin_role is null));

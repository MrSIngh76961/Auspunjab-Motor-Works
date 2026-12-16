-- Per-section access for the service_staff admin tier. Null for super_admin/workshop_manager
-- (they get full access unconditionally -- see hasSectionAccess in lib/auth/admin-permissions.ts).
alter table users add column if not exists permissions jsonb;

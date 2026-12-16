-- Whether new appointments require admin approval (PENDING_APPROVAL) or are auto-confirmed.
create table if not exists appointment_settings (
  id smallint primary key default 1 check (id = 1),
  admin_approval_required boolean not null default true
);

insert into appointment_settings (id) values (1) on conflict (id) do nothing;

alter table appointment_settings enable row level security;

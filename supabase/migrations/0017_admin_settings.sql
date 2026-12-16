-- Workshop-wide settings: profile, working hours, and notification email toggles.
-- workshop_settings and notification_settings are singleton tables (exactly one row, id = 1).

create table if not exists workshop_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null default 'AUS PUNJAB MOTOR',
  logo_path text,
  phone text,
  email text,
  address text,
  website text,
  description text,
  updated_at timestamptz not null default now()
);

insert into workshop_settings (id) values (1) on conflict (id) do nothing;

-- day_of_week matches JS Date.getDay(): 0 = Sunday .. 6 = Saturday.
create table if not exists working_hours (
  day_of_week smallint primary key check (day_of_week between 0 and 6),
  is_open boolean not null default true,
  open_time time not null default '08:30',
  close_time time not null default '17:30'
);

insert into working_hours (day_of_week, is_open, open_time, close_time) values
  (0, false, '09:00', '17:00'),
  (1, true, '08:30', '17:30'),
  (2, true, '08:30', '17:30'),
  (3, true, '08:30', '17:30'),
  (4, true, '08:30', '17:30'),
  (5, true, '08:30', '17:30'),
  (6, true, '09:00', '15:00')
on conflict (day_of_week) do nothing;

create table if not exists notification_settings (
  id smallint primary key default 1 check (id = 1),
  booking_request_received boolean not null default true,
  appointment_confirmed boolean not null default true,
  appointment_rejected boolean not null default true,
  appointment_cancelled boolean not null default true,
  appointment_rescheduled boolean not null default true,
  service_completed boolean not null default true,
  invoice_generated boolean not null default true,
  payment_receipt boolean not null default true,
  account_activation boolean not null default true
);

insert into notification_settings (id) values (1) on conflict (id) do nothing;

alter table workshop_settings enable row level security;
alter table working_hours enable row level security;
alter table notification_settings enable row level security;

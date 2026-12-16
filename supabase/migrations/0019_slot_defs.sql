-- Appointment slot definitions become admin-editable instead of a hardcoded 3-item list.
-- Rows are never deleted (disable-only via is_active), so a real FK is always safe.
create table if not exists slot_defs (
  key text primary key,
  label text not null,
  start_time time not null,
  end_time time not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into slot_defs (key, label, start_time, end_time) values
  ('morning', '9:00 AM - 11:30 AM', '09:00', '11:30'),
  ('midday', '11:30 AM - 2:30 PM', '11:30', '14:30'),
  ('afternoon', '2:30 PM - 5:30 PM', '14:30', '17:30')
on conflict (key) do nothing;

alter table slot_blocks drop constraint if exists slot_blocks_slot_key_check;
alter table slot_blocks add constraint slot_blocks_slot_key_fkey foreign key (slot_key) references slot_defs(key);

alter table appointments drop constraint if exists appointments_slot_key_check;
alter table appointments add constraint appointments_slot_key_fkey foreign key (slot_key) references slot_defs(key);

alter table appointments drop constraint if exists appointments_requested_slot_key_check;
alter table appointments add constraint appointments_requested_slot_key_fkey foreign key (requested_slot_key) references slot_defs(key);

alter table slot_defs enable row level security;

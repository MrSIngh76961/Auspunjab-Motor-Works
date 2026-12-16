alter table vehicles add column if not exists deleted_at timestamptz;

alter table vehicles drop constraint if exists vehicles_registration_number_key;

create unique index if not exists vehicles_registration_active_idx
  on vehicles (registration_number)
  where deleted_at is null;

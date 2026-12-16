alter table users
  add column if not exists address text,
  add column if not exists preferred_contact text not null default 'Email'
    check (preferred_contact in ('Email', 'Phone', 'SMS'));

-- Bank account details shown on invoices for customers paying by bank transfer.
alter table workshop_settings
  add column if not exists bank_account_name text,
  add column if not exists bank_bsb text,
  add column if not exists bank_account_number text;

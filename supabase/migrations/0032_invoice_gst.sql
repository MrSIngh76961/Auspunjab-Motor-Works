-- Optional GST on a manual invoice, applied on top of the post-discount subtotal.
-- 0 means GST was not added; invoices.amount already includes it when set.
alter table invoices add column if not exists gst_percent numeric(5, 2) not null default 0
  check (gst_percent >= 0 and gst_percent <= 100);

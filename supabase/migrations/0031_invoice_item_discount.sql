-- Per-line discount on a manual invoice, as a percentage of that line's price.
-- invoice_items.amount stays the original (pre-discount) price so the discount
-- is always visible/auditable; the billed amount is amount * (1 - discount_percent/100).
alter table invoice_items add column if not exists discount_percent numeric(5, 2) not null default 0
  check (discount_percent >= 0 and discount_percent <= 100);

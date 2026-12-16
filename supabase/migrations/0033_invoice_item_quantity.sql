-- Quantity per invoice line item (e.g. 4 spark plugs at $50 each = $200 before
-- any discount). Billed amount for a line is now amount * quantity * (1 - discount_percent/100).
alter table invoice_items add column if not exists quantity numeric(10, 2) not null default 1
  check (quantity > 0);

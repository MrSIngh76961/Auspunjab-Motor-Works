-- Quotations: a walk-in estimate created the same way as a manual invoice, but
-- marked doc_type = 'QUOTE' so it's excluded from Outstanding/Revenue totals
-- until an admin converts it into a real invoice. Converting never mutates the
-- quote in place -- it creates a new INVOICE row and stamps the quote with a
-- pointer to it, so the quote stays around as a record of what was converted.
alter table invoices add column if not exists doc_type text not null default 'INVOICE' check (doc_type in ('INVOICE', 'QUOTE'));
alter table invoices add column if not exists converted_to_invoice_id uuid references invoices(id);

create index if not exists invoices_doc_type_idx on invoices (doc_type);

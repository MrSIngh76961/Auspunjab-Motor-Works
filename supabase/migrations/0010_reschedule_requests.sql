-- Staging columns for a customer-initiated reschedule request: while status = 'RESCHEDULE_REQUESTED',
-- the live appointment_date/slot_key stay untouched (so a reject leaves the original appointment
-- active with zero changes) and the customer's requested new date/slot sit here until admin
-- approves (which copies them into appointment_date/slot_key and clears these) or rejects
-- (which just clears these and reverts status to CONFIRMED).
alter table appointments
  add column if not exists requested_date date,
  add column if not exists requested_slot_key text check (requested_slot_key in ('morning', 'midday', 'afternoon'));

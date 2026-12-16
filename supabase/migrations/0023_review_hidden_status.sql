-- A published review can be pulled back off the site by admin (mistake, or later
-- found objectionable) without rejecting it. HIDDEN = was live, now not shown;
-- fully reversible back to PUBLISHED from the Manage review modal.
alter table reviews drop constraint if exists reviews_status_check;
alter table reviews add constraint reviews_status_check
  check (status in ('PENDING', 'PUBLISHED', 'REJECTED', 'HIDDEN'));

-- Offers get an explicit active window instead of just an end date.
-- valid_until becomes valid_to; a new valid_from marks when the offer goes live.
-- Existing rows: backfill valid_from from created_at (they were live from creation).
alter table offers add column if not exists valid_from date;
update offers set valid_from = created_at::date where valid_from is null;
alter table offers alter column valid_from set not null;

alter table offers rename column valid_until to valid_to;

alter table offers drop constraint if exists offers_valid_range_check;
alter table offers add constraint offers_valid_range_check check (valid_from <= valid_to);

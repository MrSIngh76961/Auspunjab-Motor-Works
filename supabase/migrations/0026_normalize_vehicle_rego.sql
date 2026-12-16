-- Registration numbers are now canonicalised to alphanumerics-only, uppercase
-- (see lib/vehicles/rego.ts normalizeRego). Backfill existing rows so lookups by
-- the new canonical form still match. e.g. "VIC-9273" -> "VIC9273".
update vehicles
set registration_number = upper(regexp_replace(registration_number, '[^A-Za-z0-9]', '', 'g'))
where registration_number <> upper(regexp_replace(registration_number, '[^A-Za-z0-9]', '', 'g'));

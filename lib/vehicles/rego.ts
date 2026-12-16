/**
 * Canonical form of a vehicle registration/plate number for storage and lookup:
 * every non-alphanumeric character stripped, uppercased. Plates carry no meaningful
 * spacing or punctuation, so "abc 123", "ABC-123" and "ABC123" all resolve to the
 * same record. Keep this in sync with migration 0026 which backfills existing rows.
 */
export function normalizeRego(value: string): string {
  return value.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

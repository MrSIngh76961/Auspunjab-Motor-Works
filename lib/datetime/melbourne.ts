// The workshop operates in one place -- Melbourne -- so "today", "now", and "this week" must
// always mean the calendar date/time there, regardless of the server's or the viewer's own
// clock/timezone. Intl.DateTimeFormat with an explicit timeZone works the same in the browser
// and in Node, so these helpers need no server config and no "server-only" guard.

export const MELBOURNE_TZ = "Australia/Melbourne";

/** Today's calendar date in Melbourne, as "YYYY-MM-DD". Never use `new Date().toISOString().slice(0, 10)` for this -- that gives the UTC date, which is a day behind Melbourne for most of its morning. */
export function todayInMelbourne(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: MELBOURNE_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Shifts a "YYYY-MM-DD" date by `days` (negative = earlier). Pure calendar-date arithmetic -- pass it a value from `todayInMelbourne()`, not a raw `Date`. */
export function shiftDate(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** The 1st of the month, `monthsAgo` months back from today in Melbourne, as "YYYY-MM-DD". */
export function melbourneStartOfMonth(monthsAgo: number): string {
  const [y, m] = todayInMelbourne().split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - monthsAgo, 1)).toISOString().slice(0, 10);
}

/** Day-of-week (0=Sun..6=Sat, matching `Date#getDay`) and minutes since midnight, both read in Melbourne time -- for "is the workshop open right now" checks. */
export function melbourneNowParts(): { dayOfWeek: number; minutesSinceMidnight: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MELBOURNE_TZ,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(new Date());

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const DAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  return { dayOfWeek: DAY_INDEX[weekday] ?? 0, minutesSinceMidnight: hour * 60 + minute };
}

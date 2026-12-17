"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, Lock, LockOpen, Plus } from "lucide-react";
import { SectionTitle } from "@/components/admin/admin-pages";
import { AdminCard } from "@/components/admin/admin-shell";
import { AdminBookSlotModal, type AdminServiceOption } from "@/components/admin/admin-book-slot-modal";
import { blockSlot, getMonthAppointmentCounts, getSlotsForDate, unblockSlot } from "@/app/actions/slots";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasActionAccess } from "@/lib/auth/admin-permissions";
import type { AdminSlotStatus } from "@/lib/slots/dal";

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const APPOINTMENT_STATUS_PILL: Record<string, { label: string; className: string }> = {
  PENDING_APPROVAL: { label: "Pending", className: "bg-[rgba(255,112,0,0.12)] text-[#ff7000]" },
  CONFIRMED: { label: "Confirmed", className: "bg-[rgba(49,128,85,0.12)] text-[#318055]" },
  IN_PROGRESS: { label: "In Progress", className: "bg-[rgba(49,128,85,0.12)] text-[#318055]" }
};

/** Same-width pill for an appointment's status in the slot list — a shortened label so "Pending" lines up with "Confirmed". */
function AppointmentStatusPill({ status }: { status: string }) {
  const pill = APPOINTMENT_STATUS_PILL[status] ?? { label: status, className: "bg-[#e4ebe5] text-[#65756c]" };
  return (
    <span className={`inline-flex w-[92px] shrink-0 justify-center rounded-full px-2 py-1 text-[11px] font-bold ${pill.className}`}>
      {pill.label}
    </span>
  );
}

function toDateStr(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function toDateStrFromDate(d: Date) {
  return toDateStr(d.getFullYear(), d.getMonth(), d.getDate());
}

type CalendarView = "month" | "week" | "day";

export function CalendarManager({
  title,
  description,
  navTitle,
  initialDate,
  initialSlots,
  serviceOptions = []
}: {
  title: string;
  description: string;
  navTitle: string;
  initialDate: string;
  initialSlots: AdminSlotStatus[];
  serviceOptions?: AdminServiceOption[];
}) {
  const currentUser = useCurrentUser();
  const canBlock = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "calendar", "create");
  const canUnblock = hasActionAccess(currentUser?.adminRole, currentUser?.permissions, "calendar", "delete");

  const [date, setDate] = useState(initialDate);
  const [slots, setSlots] = useState(initialSlots);
  const [loading, startLoading] = useTransition();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [view, setView] = useState<CalendarView>("month");
  const [bookingSlotKey, setBookingSlotKey] = useState<string | null>(null);

  const initialParsed = useMemo(() => new Date(`${initialDate}T00:00:00`), [initialDate]);
  const [viewYear, setViewYear] = useState(initialParsed.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialParsed.getMonth());
  const [monthCounts, setMonthCounts] = useState<Record<string, number>>({});
  const [weekCounts, setWeekCounts] = useState<Record<string, number>>({});

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-AU", { month: "long", year: "numeric" });

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const result: (number | null)[] = [];
    for (let i = 0; i < startOffset; i++) result.push(null);
    for (let d = 1; d <= daysInMonth; d++) result.push(d);
    return result;
  }, [viewYear, viewMonth]);

  useEffect(() => {
    getMonthAppointmentCounts(viewYear, viewMonth).then(setMonthCounts);
  }, [viewYear, viewMonth]);

  const weekDays = useMemo(() => {
    const anchor = new Date(`${date}T00:00:00`);
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() - ((anchor.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [date]);

  const weekMonthKeys = useMemo(() => Array.from(new Set(weekDays.map((d) => `${d.getFullYear()}-${d.getMonth()}`))), [weekDays]);

  useEffect(() => {
    if (view !== "week") return;
    let cancelled = false;
    Promise.all(
      weekMonthKeys.map((key) => {
        const [y, m] = key.split("-").map(Number);
        return getMonthAppointmentCounts(y, m);
      })
    ).then((results) => {
      if (!cancelled) setWeekCounts(Object.assign({}, ...results));
    });
    return () => {
      cancelled = true;
    };
  }, [view, weekMonthKeys]);

  const calendarRef = useRef<HTMLDivElement>(null);
  const [calendarHeight, setCalendarHeight] = useState<number>();

  useEffect(() => {
    const el = calendarRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setCalendarHeight(entry.contentRect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function refresh(forDate: string) {
    startLoading(async () => {
      const data = await getSlotsForDate(forDate);
      setSlots(data);
    });
  }

  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    startLoading(async () => {
      const data = await getSlotsForDate(date);
      setSlots(data);
    });
  }, [date]);

  function goPrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else setViewMonth((m) => m - 1);
  }

  function goNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else setViewMonth((m) => m + 1);
  }

  function shiftDate(days: number) {
    setDate((prev) => {
      const d = new Date(`${prev}T00:00:00`);
      d.setDate(d.getDate() + days);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
      return toDateStrFromDate(d);
    });
  }

  function goPrev() {
    if (view === "month") goPrevMonth();
    else if (view === "week") shiftDate(-7);
    else shiftDate(-1);
  }

  function goNext() {
    if (view === "month") goNextMonth();
    else if (view === "week") shiftDate(7);
    else shiftDate(1);
  }

  function selectDay(day: number) {
    setDate(toDateStr(viewYear, viewMonth, day));
  }

  async function handleBlock(slot: AdminSlotStatus) {
    setPendingKey(slot.key);
    const fd = new FormData();
    fd.set("slotDate", date);
    fd.set("slotKey", slot.key);
    await blockSlot(undefined, fd);
    setPendingKey(null);
    refresh(date);
  }

  async function handleUnblock(slot: AdminSlotStatus) {
    setPendingKey(slot.key);
    const fd = new FormData();
    fd.set("slotDate", date);
    fd.set("slotKey", slot.key);
    await unblockSlot(undefined, fd);
    setPendingKey(null);
    refresh(date);
  }

  const openCount = slots.filter((s) => !s.blocked && !s.outsideHours && s.appointments.length < s.capacity).length;
  const fullCount = slots.filter((s) => s.appointments.length >= s.capacity).length;

  const headerLabel =
    view === "month"
      ? monthLabel
      : view === "week"
        ? `${weekDays[0].toLocaleDateString("en-AU", { day: "numeric", month: "short" })} – ${weekDays[6].toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })}`
        : new Date(`${date}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const tabClass = (v: CalendarView) =>
    view === v
      ? "rounded-lg bg-[#193b2e] px-3 py-2 text-xs font-bold text-[var(--gold)]"
      : "rounded-lg border border-[#d8e3d9] px-3 py-2 text-xs font-bold text-[#17342b] hover:bg-[#f5f8f3]";

  return (
    <>
      <SectionTitle eyebrow={navTitle} title={title} />
      <p className="-mt-3 mb-7 max-w-2xl text-[15px] leading-7 text-[#5d7165]">{description}</p>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px] xl:items-start">
        <div ref={calendarRef}>
          <AdminCard className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={goPrev}
                  aria-label="Previous"
                  className="rounded-lg border border-[#d8e3d9] p-2 text-[#17342b] hover:bg-[#f5f8f3]"
                >
                  <ChevronLeft size={16} />
                </button>
                <h3 className="text-xl font-bold">{headerLabel}</h3>
                <button
                  onClick={goNext}
                  aria-label="Next"
                  className="rounded-lg border border-[#d8e3d9] p-2 text-[#17342b] hover:bg-[#f5f8f3]"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setView("month")} className={tabClass("month")}>
                  Month
                </button>
                <button onClick={() => setView("week")} className={tabClass("week")}>
                  Week
                </button>
                <button onClick={() => setView("day")} className={tabClass("day")}>
                  Day
                </button>
              </div>
            </div>

            <div className="mt-6 flex min-h-[520px] flex-col justify-center">
              {view === "month" && (
                <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-[#dce7dc] bg-[#dce7dc]">
                  {WEEKDAY_LABELS.map((day) => (
                    <div key={day} className="bg-[#f5f8f3] p-3 text-center text-xs font-black text-[#718177]">
                      {day}
                    </div>
                  ))}
                  {cells.map((day, i) => {
                    if (day === null) return <div key={`pad-${i}`} className="min-h-24 bg-[#fbfbf6]" />;
                    const dateStr = toDateStr(viewYear, viewMonth, day);
                    const isSelected = dateStr === date;
                    const count = monthCounts[dateStr] ?? 0;
                    return (
                      <button
                        key={dateStr}
                        onClick={() => selectDay(day)}
                        className={`min-h-24 bg-[#fffdf7] p-2 text-left text-xs transition hover:bg-[#f5f8f3] ${isSelected ? "ring-2 ring-[#ff7000] ring-inset" : ""}`}
                      >
                        <span className="font-bold text-[#819086]">{day}</span>
                        {count > 0 && (
                          <span
                            className={`mt-2 block rounded-lg p-2 text-[10px] font-bold ${count >= 3 ? "bg-[rgba(255,112,0,0.1)] text-[#ff7000]" : "bg-[#dfeee1] text-[#326449]"}`}
                          >
                            {count} {count === 1 ? "appointment" : "appointments"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {view === "week" && (
                <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-[#dce7dc] bg-[#dce7dc]">
                  {weekDays.map((d) => {
                    const dateStr = toDateStrFromDate(d);
                    const isSelected = dateStr === date;
                    const count = weekCounts[dateStr] ?? 0;
                    return (
                      <button
                        key={dateStr}
                        onClick={() => {
                          setDate(dateStr);
                          setViewYear(d.getFullYear());
                          setViewMonth(d.getMonth());
                        }}
                        className={`min-h-32 bg-[#fffdf7] p-3 text-left text-xs transition hover:bg-[#f5f8f3] ${isSelected ? "ring-2 ring-[#ff7000] ring-inset" : ""}`}
                      >
                        <span className="block text-[10px] font-black tracking-[0.1em] text-[#a3b0a8] uppercase">
                          {WEEKDAY_LABELS[(d.getDay() + 6) % 7]}
                        </span>
                        <span className="mt-1 block text-lg font-bold text-[#17342b]">{d.getDate()}</span>
                        {count > 0 && (
                          <span
                            className={`mt-3 block rounded-lg p-2 text-[10px] font-bold ${count >= 3 ? "bg-[rgba(255,112,0,0.1)] text-[#ff7000]" : "bg-[#dfeee1] text-[#326449]"}`}
                          >
                            {count} {count === 1 ? "appointment" : "appointments"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {view === "day" && (
                <div className="rounded-xl border border-[#dce7dc] bg-[#fffdf7] p-10 text-center">
                  <p className="text-xs font-black tracking-[0.18em] text-[#ff7000] uppercase">Selected day</p>
                  <h4 className="mt-3 text-4xl font-black tracking-[-0.03em] text-[#17342b]">{new Date(`${date}T00:00:00`).getDate()}</h4>
                  <p className="mt-1 text-sm font-semibold text-[#65776c]">
                    {new Date(`${date}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long", month: "long", year: "numeric" })}
                  </p>
                  <p className="mt-5 text-xs font-semibold text-[#89968e]">
                    {openCount} available · {fullCount} full · {slots.length} total
                  </p>
                  <p className="mt-6 text-xs text-[#a3b0a8]">
                    Use the arrows above to move between days. Slot details and actions are in the panel on the right.
                  </p>
                </div>
              )}
            </div>
          </AdminCard>
        </div>

        <AdminCard className="flex flex-col p-6 xl:overflow-hidden" style={calendarHeight ? { maxHeight: calendarHeight } : undefined}>
          <div className="flex shrink-0 items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-black tracking-[0.18em] text-[#ff7000] uppercase">Selected date</p>
              <h3 className="mt-2 text-2xl font-bold">{date}</h3>
            </div>
            {serviceOptions.length > 0 && openCount > 0 && (
              <button
                type="button"
                onClick={() => setBookingSlotKey("")}
                className="inline-flex items-center gap-1 rounded-xl bg-[#ff7000] px-3 py-2 text-xs font-black text-[#17342b] transition hover:bg-[#e05e00]"
              >
                <Plus size={14} /> Book
              </button>
            )}
          </div>
          <p className="mt-2 shrink-0 text-xs font-semibold text-[#89968e]">
            {openCount} available · {fullCount} full · {slots.length} total
          </p>

          <div className="mt-6 min-h-0 flex-1 space-y-3 overflow-y-auto">
            {loading ? (
              <p className="text-sm text-[#65756c]">Loading slots...</p>
            ) : (
              slots.map((slot) => {
                const count = slot.appointments.length;
                const full = count >= slot.capacity;
                const isAvailable = !slot.outsideHours && !slot.blocked && !full;
                return (
                  <div
                    key={slot.key}
                    onClick={isAvailable && serviceOptions.length > 0 ? () => setBookingSlotKey(slot.key) : undefined}
                    className={`rounded-xl border border-[#e0e9e0] bg-[#f8faf6] px-4 py-3 text-sm transition ${
                      isAvailable && serviceOptions.length > 0 ? "cursor-pointer hover:border-[#ff7000] hover:bg-white" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{slot.label}</span>
                      {count > 0 ? (
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                            full ? "bg-[rgba(178,79,74,0.12)] text-[#b24f43]" : "bg-[rgba(255,112,0,0.12)] text-[#ff7000]"
                          }`}
                        >
                          {full ? "Full" : `${count}/${slot.capacity} booked`}
                        </span>
                      ) : slot.outsideHours ? (
                        <span className="rounded-full bg-[rgba(122,138,128,0.14)] px-3 py-1 text-[11px] font-bold text-[#7a8a80]">
                          Closed
                        </span>
                      ) : slot.blocked ? (
                        <span className="rounded-full bg-[rgba(178,79,74,0.12)] text-[#b24f43] px-3 py-1 text-[11px] font-bold">
                          Blocked
                        </span>
                      ) : (
                        <span className="rounded-full bg-[rgba(49,128,85,0.12)] px-3 py-1 text-[11px] font-bold text-[#318055]">
                          Available
                        </span>
                      )}
                    </div>
                    {count > 0 ? (
                      <div className="mt-2 space-y-1.5">
                        {slot.appointments.map((a) => (
                          <div key={a.id} className="flex items-center justify-between gap-2 text-xs text-[#65776c]">
                            <span>
                              {a.customerName} &middot; {a.serviceTitle}
                            </span>
                            <AppointmentStatusPill status={a.status} />
                          </div>
                        ))}
                      </div>
                    ) : slot.outsideHours ? (
                      <p className="mt-2 text-xs text-[#89968e]">Outside working hours for this day.</p>
                    ) : (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        {isAvailable && serviceOptions.length > 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setBookingSlotKey(slot.key);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#2f8a55] hover:underline"
                          >
                            Book slot &rarr;
                          </button>
                        ) : (
                          <span />
                        )}
                        {(slot.blocked ? canUnblock : canBlock) && (
                          <button
                            disabled={pendingKey === slot.key}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (slot.blocked) handleUnblock(slot);
                              else handleBlock(slot);
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff7000] disabled:opacity-40"
                          >
                            {slot.blocked ? <LockOpen size={13} /> : <Lock size={13} />}
                            {pendingKey === slot.key ? "Updating..." : slot.blocked ? "Unblock slot" : "Block slot"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </AdminCard>
      </div>

      {bookingSlotKey !== null && (
        <AdminBookSlotModal
          initialDate={date}
          initialSlotKey={bookingSlotKey || undefined}
          serviceOptions={serviceOptions}
          onClose={() => setBookingSlotKey(null)}
          onBooked={() => {
            refresh(date);
            getMonthAppointmentCounts(viewYear, viewMonth).then(setMonthCounts);
          }}
        />
      )}
    </>
  );
}

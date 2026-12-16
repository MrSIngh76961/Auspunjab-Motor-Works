"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CalendarDays, CarFront, FileText, Search } from "lucide-react";
import { searchPortal, type PortalSearchResult } from "@/app/actions/portal-search";

const EMPTY_RESULT: PortalSearchResult = { appointments: [], vehicles: [], invoices: [] };

const GROUPS = [
  { key: "appointments" as const, label: "Appointments", icon: CalendarDays },
  { key: "vehicles" as const, label: "Vehicles", icon: CarFront },
  { key: "invoices" as const, label: "Invoices", icon: FileText }
];

export function PortalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<PortalSearchResult>(EMPTY_RESULT);
  const [resolvedQuery, setResolvedQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLLabelElement>(null);

  const trimmedQuery = query.trim();
  const isSearchable = trimmedQuery.length >= 2;
  const loading = isSearchable && resolvedQuery !== trimmedQuery;

  useEffect(() => {
    if (!isSearchable) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchPortal(trimmedQuery).then((data) => {
        if (cancelled) return;
        setResult(data);
        setResolvedQuery(trimmedQuery);
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery, isSearchable]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  const updatePosition = useCallback(() => {
    if (!wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const boxWidth = Math.min(Math.max(rect.width, 320), window.innerWidth - 32);
    const left = Math.max(rect.right - boxWidth, 16);
    setPos({ top: rect.bottom + 8, left, width: rect.width });
  }, []);

  useEffect(() => {
    if (!open) return;
    let frame = requestAnimationFrame(function track() {
      updatePosition();
      frame = requestAnimationFrame(track);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, updatePosition]);

  function handleFocus() {
    updatePosition();
    setOpen(true);
  }

  function goTo(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  const hasResults = result.appointments.length > 0 || result.vehicles.length > 0 || result.invoices.length > 0;

  return (
    <>
      <label
        ref={wrapRef}
        className="hidden h-11 w-56 items-center gap-2 rounded-xl border border-white/12 bg-white/[0.08] px-3 text-white/45 focus-within:border-white/30 md:flex"
      >
        <Search size={17} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={handleFocus}
          placeholder="Search portal"
          className="w-full bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none"
        />
        <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-white/35 lg:block">⌘K</kbd>
      </label>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <button aria-label="Close search" onClick={() => setOpen(false)} className="fixed inset-0 z-[9998] cursor-default" />
            <div
              style={{ top: pos.top, left: pos.left, width: Math.max(pos.width, 320) }}
              className="fixed z-[9999] overflow-hidden rounded-2xl border border-[#e0e9e0] bg-white text-[#17342b] shadow-[0_24px_60px_rgba(0,0,0,0.24)]"
            >
              {!isSearchable ? (
                <p className="px-4 py-6 text-center text-sm text-[#65756c]">
                  Type at least 2 characters to search your appointments, vehicles, and invoices.
                </p>
              ) : loading ? (
                <p className="px-4 py-6 text-center text-sm text-[#65756c]">Searching…</p>
              ) : !hasResults ? (
                <p className="px-4 py-6 text-center text-sm text-[#65756c]">No results for &ldquo;{query.trim()}&rdquo;.</p>
              ) : (
                <div className="max-h-96 overflow-y-auto py-2">
                  {GROUPS.map(({ key, label, icon: Icon }) => {
                    const items = result[key];
                    if (items.length === 0) return null;
                    return (
                      <div key={key} className="px-2 py-1">
                        <p className="px-2 py-1.5 text-[10px] font-black tracking-[0.14em] text-[#8a968f] uppercase">{label}</p>
                        {items.map((item) => (
                          <button
                            key={item.id}
                            onClick={() => goTo(item.href)}
                            className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-[#f8faf6]"
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[rgba(255,112,0,0.08)] text-[#ff7000]">
                              <Icon size={16} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-bold">{item.title}</span>
                              <span className="block truncate text-xs text-[#728077]">{item.subtitle}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>,
          document.body
        )}
    </>
  );
}

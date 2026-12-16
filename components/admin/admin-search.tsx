"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CalendarDays, CarFront, FileText, Percent, Settings, Star, Users, Wrench, Search } from "lucide-react";
import { searchAdmin, type AdminSearchResult } from "@/app/actions/admin-search";
import { useCurrentUser } from "@/components/providers/current-user-context";
import { hasSectionAccess } from "@/lib/auth/admin-permissions";

const EMPTY_RESULT: AdminSearchResult = {
  appointments: [],
  customers: [],
  vehicles: [],
  invoices: [],
  offers: [],
  reviews: [],
  services: [],
  settings: []
};

const GROUPS = [
  { key: "appointments" as const, label: "Appointments", icon: CalendarDays },
  { key: "customers" as const, label: "Customers", icon: Users },
  { key: "vehicles" as const, label: "Vehicles", icon: CarFront },
  { key: "invoices" as const, label: "Invoices", icon: FileText },
  { key: "offers" as const, label: "Offers", icon: Percent },
  { key: "reviews" as const, label: "Reviews", icon: Star },
  { key: "services" as const, label: "Services", icon: Wrench },
  { key: "settings" as const, label: "Settings", icon: Settings }
];

export function AdminSearch() {
  const router = useRouter();
  const currentUser = useCurrentUser();
  const searchableGroups = GROUPS.filter(({ key }) => hasSectionAccess(currentUser?.adminRole, currentUser?.permissions, key));
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<AdminSearchResult>(EMPTY_RESULT);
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
      searchAdmin(trimmedQuery).then((data) => {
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
    const boxWidth = Math.min(Math.max(rect.width, 340), window.innerWidth - 32);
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

  const hasResults = searchableGroups.some(({ key }) => result[key].length > 0);

  return (
    <>
      <label
        ref={wrapRef}
        className="hidden h-11 w-56 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.08] px-3 text-white/50 focus-within:border-white/30 md:flex"
      >
        <Search size={17} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={handleFocus}
          placeholder="Search admin"
          className="w-full bg-transparent text-xs text-white placeholder:text-white/50 focus:outline-none"
        />
        <kbd className="hidden rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-white/35 lg:block">⌘K</kbd>
      </label>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <button aria-label="Close search" onClick={() => setOpen(false)} className="fixed inset-0 z-[9998] cursor-default" />
            <div
              style={{ top: pos.top, left: pos.left, width: Math.max(pos.width, 340) }}
              className="fixed z-[9999] overflow-hidden rounded-2xl border border-[#e0e9e0] bg-white text-[#17342b] shadow-[0_24px_60px_rgba(0,0,0,0.24)]"
            >
              {!isSearchable ? (
                <p className="px-4 py-6 text-center text-sm text-[#65756c]">
                  {searchableGroups.length === 0
                    ? "You don't have access to any searchable sections."
                    : `Type at least 2 characters to search ${searchableGroups.map((g) => g.label.toLowerCase()).join(", ")}.`}
                </p>
              ) : loading ? (
                <p className="px-4 py-6 text-center text-sm text-[#65756c]">Searching…</p>
              ) : !hasResults ? (
                <p className="px-4 py-6 text-center text-sm text-[#65756c]">No results for &ldquo;{query.trim()}&rdquo;.</p>
              ) : (
                <div className="max-h-96 overflow-y-auto py-2">
                  {searchableGroups.map(({ key, label, icon: Icon }) => {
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

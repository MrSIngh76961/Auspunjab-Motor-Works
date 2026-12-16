"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { StaffPermissions } from "@/lib/auth/admin-permissions";

export type CurrentUser = {
  name: string;
  email: string;
  role: "customer" | "admin";
  adminRole?: "super_admin" | "workshop_manager" | "service_staff";
  permissions?: StaffPermissions | null;
  memberSince: string;
  avatarUrl?: string | null;
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const CurrentUserContext = createContext<CurrentUser | null>(null);

export function CurrentUserProvider({ user, children }: { user: CurrentUser | null; children: ReactNode }) {
  return <CurrentUserContext.Provider value={user}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser() {
  return useContext(CurrentUserContext);
}

export function useCurrentUserInitials() {
  const user = useCurrentUser();
  return user ? initialsOf(user.name) : "";
}

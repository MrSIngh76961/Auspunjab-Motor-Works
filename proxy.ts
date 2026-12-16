import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_NAME, decrypt } from "@/lib/auth/session";

const ADMIN_PREFIX = "/admin";
const ADMIN_LOGIN_PATH = "/admin/login";
const CUSTOMER_PREFIX = "/account";
const AUTH_PATH = "/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await decrypt(request.cookies.get(COOKIE_NAME)?.value);
  const isAdmin = session?.role === "admin";
  // A session issued before admin tiers existed (or any other reason adminRole is missing)
  // isn't usable for admin routing -- treat it as needing fresh login rather than looping.
  // Only two tiers are actually used: super_admin (full access) and service_staff
  // (permission-gated). workshop_manager exists in the DB enum but isn't assigned to anyone.
  const hasValidAdminRole = session?.adminRole === "super_admin" || session?.adminRole === "service_staff";

  if (pathname === ADMIN_LOGIN_PATH) {
    if (isAdmin && hasValidAdminRole) return NextResponse.redirect(new URL(ADMIN_PREFIX, request.url));
    return NextResponse.next();
  }

  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (!session?.userId) return NextResponse.redirect(new URL(ADMIN_LOGIN_PATH, request.url));
    if (!isAdmin) return NextResponse.redirect(new URL(CUSTOMER_PREFIX, request.url));
    if (!hasValidAdminRole) return NextResponse.redirect(new URL(ADMIN_LOGIN_PATH, request.url));
    // Per-section access (e.g. a service_staff account without Settings permission) is checked
    // server-side in app/admin/[section]/page.tsx, which can render an in-page "Access denied"
    // state -- the middleware only needs to confirm this is a valid, currently-active admin.
  }

  if (pathname.startsWith(CUSTOMER_PREFIX)) {
    if (!session?.userId) return NextResponse.redirect(new URL(AUTH_PATH, request.url));
    if (isAdmin) return NextResponse.redirect(new URL(ADMIN_PREFIX, request.url));
  }

  if (pathname === AUTH_PATH && session?.userId) {
    return NextResponse.redirect(new URL(isAdmin ? ADMIN_PREFIX : CUSTOMER_PREFIX, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/auth"]
};

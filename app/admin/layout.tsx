import { getCurrentUser } from "@/lib/auth/dal";
import { CurrentUserProvider, type CurrentUser } from "@/components/providers/current-user-context";
import { NotificationsProvider } from "@/components/providers/notifications-context";
import { getMyNotifications } from "@/lib/notifications/dal";
import { logout } from "@/app/actions/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, notifications] = await Promise.all([getCurrentUser(), getMyNotifications()]);

  // A disabled admin/staff account keeps its session cookie until it actually logs out --
  // Server Components can't delete cookies mid-render, so block all real content here instead
  // of redirecting (redirecting to /admin/login would just bounce back via proxy.ts since the
  // cookie is still technically valid). Logout below runs as a real Server Action, which *is*
  // allowed to clear it. Mirrors the same check on the customer side (app/account/layout.tsx).
  if (user && !user.is_active) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#edf0e9] px-4">
        <div className="w-full max-w-md rounded-[24px] border border-[rgba(28,75,59,0.14)] bg-[#fffdf7] p-8 text-center shadow-[0_20px_60px_rgba(0,0,0,0.1)]">
          <h1 className="text-xl font-bold text-[#193229]">Account disabled</h1>
          <p className="mt-3 text-sm leading-6 text-[#65756c]">Your account has been disabled. Please contact your admin for assistance.</p>
          <form action={logout} className="mt-6">
            <button
              type="submit"
              className="w-full rounded-xl bg-[#ff7000] px-4 py-3 text-sm font-black text-[#17342b] transition hover:bg-[#e05e00]"
            >
              Log out
            </button>
          </form>
        </div>
      </main>
    );
  }

  const currentUser: CurrentUser | null = user
    ? {
        name: user.name,
        email: user.email,
        role: user.role as "customer" | "admin",
        adminRole: (user.admin_role as CurrentUser["adminRole"]) ?? undefined,
        permissions: (user.permissions as CurrentUser["permissions"]) ?? null,
        memberSince: new Date(user.created_at).toLocaleDateString("en-AU", { month: "long", year: "numeric" })
      }
    : null;

  return (
    <CurrentUserProvider user={currentUser}>
      <NotificationsProvider key={user?.id ?? "anon"} userId={user?.id ?? ""} initialNotifications={notifications}>
        {children}
      </NotificationsProvider>
    </CurrentUserProvider>
  );
}

import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { NotificationBell } from "@/components/notification-bell";
import type { SafeUserProfile } from "@/services/auth.service";
import { listNotificationsForUser } from "@/services/notification.service";

interface AppNavbarProps {
  user: SafeUserProfile;
}

export async function AppNavbar({ user }: AppNavbarProps) {
  const { notifications, unreadCount } = await listNotificationsForUser(
    user.id,
  );

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link
            href="/dashboard"
            className="text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-slate-700"
          >
            RequestHub
          </Link>

          <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
            <Link
              href="/dashboard"
              className="py-1 transition-colors hover:text-slate-900"
            >
              Dashboard
            </Link>
            {user.role === "ADMIN" && (
              <Link
                href="/admin/users"
                className="py-1 transition-colors hover:text-slate-900"
              >
                User Management
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <NotificationBell
            initialNotifications={notifications}
            initialUnreadCount={unreadCount}
          />
          <div className="hidden text-right text-xs text-slate-600 sm:block">
            <p className="font-medium text-slate-900">{user.full_name}</p>
            <p>{user.role}</p>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}

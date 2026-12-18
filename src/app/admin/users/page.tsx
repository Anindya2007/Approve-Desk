import { redirect } from "next/navigation";
import { AdminUserManagement } from "@/components/admin-user-management";
import { AppNavbar } from "@/components/app-navbar";
import { StatCard } from "@/components/stat-card";
import {
  listAdminActivity,
  listUsersForAdmin,
} from "@/services/admin.service";
import { getCurrentUser } from "@/services/auth.service";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  // Server-side authorization check: non-admins cannot access /admin/users.
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [usersResult, activityResult] = await Promise.all([
    listUsersForAdmin(user),
    listAdminActivity(user),
  ]);

  const users = usersResult.ok ? usersResult.data : [];
  const adminActivities = activityResult.ok ? activityResult.data : [];

  const totalCreators = users.filter((u) => u.role === "CREATOR").length;
  const totalReviewers = users.filter((u) => u.role === "REVIEWER").length;
  const activeUsers = users.filter((u) => u.account_status === "ACTIVE").length;
  const suspendedUsers = users.filter(
    (u) => u.account_status === "SUSPENDED",
  ).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <AppNavbar user={user} />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage registered user roles and account access across RequestHub.
          </p>
        </div>

        {!usersResult.ok && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {usersResult.error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <StatCard label="Total Users" value={users.length} />
          <StatCard label="Creators" value={totalCreators} />
          <StatCard label="Reviewers" value={totalReviewers} />
          <StatCard label="Active Users" value={activeUsers} />
          <StatCard label="Suspended Users" value={suspendedUsers} />
        </div>

        <AdminUserManagement currentAdminId={user.id} users={users} />

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Administrative Activity History
          </h2>
          {!activityResult.ok ? (
            <p className="mt-3 text-sm text-red-700">{activityResult.error}</p>
          ) : adminActivities.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">
              No administrative user changes recorded yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {adminActivities.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3 text-sm last:border-b-0"
                >
                  <span className="text-slate-800">
                    <span className="font-medium">{item.performer_name}</span>{" "}
                    performed <span className="font-medium">{item.action}</span>{" "}
                    on{" "}
                    <span className="font-medium">
                      {item.affected_user_name}
                    </span>{" "}
                    ({item.affected_user_email}): {item.previous_value} →{" "}
                    {item.new_value}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { AppNavbar } from "@/components/app-navbar";
import { CreatorDashboard } from "@/components/creator-dashboard";
import { ReviewerDashboard } from "@/components/reviewer-dashboard";
import { getCurrentUser } from "@/services/auth.service";
import {
  getAdminOverviewStats,
  getAllRequestActivitiesForAdmin,
  getReviewerStats,
  listRequests,
} from "@/services/request.service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch role-specific dashboard data in parallel to minimize page load latency.
  const [requestsResult, reviewerStats, adminStats, adminActivities] =
    await Promise.all([
      listRequests(user),
      user.role === "REVIEWER" ? getReviewerStats(user.id) : null,
      user.role === "ADMIN" ? getAdminOverviewStats() : null,
      user.role === "ADMIN" ? getAllRequestActivitiesForAdmin() : null,
    ]);

  const requests = requestsResult.ok ? requestsResult.data : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <AppNavbar user={user} />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {user.role} Dashboard
          </p>
          <h1 className="mt-1 break-words text-2xl font-bold text-slate-900">
            Welcome, {user.full_name}
          </h1>
          <p className="mt-1 break-words text-sm text-slate-600">
            {user.email} · Role:{" "}
            <span className="font-medium">{user.role}</span> · Status:{" "}
            <span className="font-medium">{user.account_status}</span>
          </p>
        </div>

        {!requestsResult.ok && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {requestsResult.error}
          </div>
        )}

        {user.role === "CREATOR" && (
          <CreatorDashboard user={user} requests={requests} />
        )}

        {user.role === "REVIEWER" && reviewerStats && (
          <ReviewerDashboard
            user={user}
            requests={requests}
            stats={reviewerStats}
          />
        )}

        {user.role === "ADMIN" && adminStats && adminActivities && (
          <AdminDashboard
            user={user}
            requests={requests}
            stats={adminStats}
            requestActivities={adminActivities}
          />
        )}
      </main>
    </div>
  );
}

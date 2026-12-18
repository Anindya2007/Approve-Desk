import Link from "next/link";
import { ActivityList } from "@/components/activity-list";
import { CreateRequestForm } from "@/components/create-request-form";
import { RequestListTable } from "@/components/request-list-table";
import { StatCard } from "@/components/stat-card";
import type { SafeUserProfile } from "@/services/auth.service";
import type { RequestActivityRow, RequestWithUsers } from "@/types/database";

interface AdminDashboardProps {
  user: SafeUserProfile;
  stats: {
    totalUsers: number;
    totalCreators: number;
    totalReviewers: number;
    totalRequests: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
    cancelledRequests: number;
  };
  requests: RequestWithUsers[];
  requestActivities: (RequestActivityRow & { request_title: string })[];
}

export function AdminDashboard({
  user,
  stats,
  requests,
  requestActivities,
}: AdminDashboardProps) {
  const pending = requests.filter((r) => r.status === "SUBMITTED");
  const approvedByMe = requests.filter(
    (r) => r.status === "APPROVED" && r.reviewed_by === user.id,
  );
  const rejectedByMe = requests.filter(
    (r) => r.status === "REJECTED" && r.reviewed_by === user.id,
  );

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            User Management
          </h2>
          <p className="text-sm text-slate-600">
            Assign Creator/Reviewer roles, suspend or restore accounts, and view
            admin activity.
          </p>
        </div>
        <Link
          href="/admin/users"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          User Management
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total Users" value={stats.totalUsers} />
        <StatCard label="Creators" value={stats.totalCreators} />
        <StatCard label="Reviewers" value={stats.totalReviewers} />
        <StatCard label="Total Requests" value={stats.totalRequests} />
        <StatCard label="Pending Requests" value={stats.pendingRequests} />
        <StatCard label="Approved" value={stats.approvedRequests} />
        <StatCard label="Rejected" value={stats.rejectedRequests} />
        <StatCard label="Cancelled" value={stats.cancelledRequests} />
      </div>

      <CreateRequestForm isSuspended={user.account_status === "SUSPENDED"} />

      <RequestListTable
        title="Pending Requests"
        requests={pending}
        emptyMessage="No submitted requests awaiting review."
        showCreator
      />

      <div className="grid gap-6 md:grid-cols-2">
        <RequestListTable
          title="Approved by Me"
          requests={approvedByMe}
          emptyMessage="You have not approved any requests yet."
          showCreator
          showReviewInfo
        />
        <RequestListTable
          title="Rejected by Me"
          requests={rejectedByMe}
          emptyMessage="You have not rejected any requests yet."
          showCreator
          showReviewInfo
        />
      </div>

      <RequestListTable
        title="All Requests"
        requests={requests}
        emptyMessage="No requests have been created yet."
        showCreator
        showReviewInfo
      />

      <ActivityList
        title="Request Activity History"
        items={requestActivities}
        emptyMessage="No request activity recorded yet."
      />
    </div>
  );
}

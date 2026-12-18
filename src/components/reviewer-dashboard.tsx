import { RequestListTable } from "@/components/request-list-table";
import { StatCard } from "@/components/stat-card";
import type { SafeUserProfile } from "@/services/auth.service";
import type { RequestWithUsers } from "@/types/database";

interface ReviewerDashboardProps {
  user: SafeUserProfile;
  requests: RequestWithUsers[];
  stats: {
    totalSubmitted: number;
    pendingCount: number;
    approvedByMe: number;
    rejectedByMe: number;
  };
}

export function ReviewerDashboard({
  user,
  requests,
  stats,
}: ReviewerDashboardProps) {
  const pending = requests.filter((r) => r.status === "SUBMITTED");
  const approvedByMe = requests.filter(
    (r) => r.status === "APPROVED" && r.reviewed_by === user.id,
  );
  const rejectedByMe = requests.filter(
    (r) => r.status === "REJECTED" && r.reviewed_by === user.id,
  );
  const reviewHistory = requests.filter((r) => r.reviewed_by === user.id);

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total Submitted" value={stats.totalSubmitted} />
        <StatCard label="Pending Reviews" value={stats.pendingCount} />
        <StatCard label="Approved by Me" value={stats.approvedByMe} />
        <StatCard label="Rejected by Me" value={stats.rejectedByMe} />
      </div>

      <RequestListTable
        title="Pending Reviews"
        requests={pending}
        emptyMessage="No submitted requests are awaiting review."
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
        title="Review History"
        requests={reviewHistory}
        emptyMessage="No review decisions recorded yet."
        showCreator
        showReviewInfo
      />
    </div>
  );
}

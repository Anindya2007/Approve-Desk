import { CreateRequestForm } from "@/components/create-request-form";
import { RequestListTable } from "@/components/request-list-table";
import { StatCard } from "@/components/stat-card";
import type { SafeUserProfile } from "@/services/auth.service";
import type { RequestWithUsers } from "@/types/database";

interface CreatorDashboardProps {
  user: SafeUserProfile;
  requests: RequestWithUsers[];
}

export function CreatorDashboard({ user, requests }: CreatorDashboardProps) {
  const drafts = requests.filter((r) => r.status === "DRAFT");
  const submitted = requests.filter((r) => r.status === "SUBMITTED");
  const approved = requests.filter((r) => r.status === "APPROVED");
  const rejected = requests.filter((r) => r.status === "REJECTED");
  const cancelled = requests.filter((r) => r.status === "CANCELLED");

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total Created" value={requests.length} />
        <StatCard label="Drafts" value={drafts.length} />
        <StatCard label="Submitted" value={submitted.length} />
        <StatCard label="Approved" value={approved.length} />
        <StatCard label="Rejected" value={rejected.length} />
        <StatCard label="Cancelled" value={cancelled.length} />
      </div>

      <CreateRequestForm isSuspended={user.account_status === "SUSPENDED"} />

      <RequestListTable
        title="My Requests"
        requests={requests}
        emptyMessage="You have not created any requests yet."
        showReviewInfo
      />

      <div className="grid gap-6 md:grid-cols-2">
        <RequestListTable
          title="Drafts"
          requests={drafts}
          emptyMessage="No draft requests."
        />
        <RequestListTable
          title="Submitted"
          requests={submitted}
          emptyMessage="No submitted requests awaiting review."
        />
        <RequestListTable
          title="Approved"
          requests={approved}
          emptyMessage="No approved requests."
          showReviewInfo
        />
        <RequestListTable
          title="Rejected"
          requests={rejected}
          emptyMessage="No rejected requests."
          showReviewInfo
        />
      </div>

      <RequestListTable
        title="Cancelled"
        requests={cancelled}
        emptyMessage="No cancelled requests."
      />
    </div>
  );
}

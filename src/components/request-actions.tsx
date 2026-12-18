"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RequestStatus, UserRole } from "@/types/database";

interface RequestActionsProps {
  requestId: string;
  currentStatus: RequestStatus;
  userRole: UserRole;
  isOwner: boolean;
  isSuspended: boolean;
}

export function RequestActions({
  requestId,
  currentStatus,
  userRole,
  isOwner,
  isSuspended,
}: RequestActionsProps) {
  const router = useRouter();
  const [reviewDescription, setReviewDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<RequestStatus | null>(
    null,
  );

  async function handleTransition(nextStatus: Exclude<RequestStatus, "DRAFT">) {
    setError(null);
    setSuccess(null);

    const isDecision = nextStatus === "APPROVED" || nextStatus === "REJECTED";
    if (isDecision && reviewDescription.trim().length < 3) {
      setError(
        "Please enter a Review Description (at least 3 characters) before approving or rejecting.",
      );
      return;
    }

    setLoadingStatus(nextStatus);
    try {
      const response = await fetch(`/api/requests/${requestId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          ...(isDecision
            ? { reviewDescription: reviewDescription.trim() }
            : {}),
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to update request status.");
        return;
      }

      setReviewDescription("");
      if (nextStatus === "APPROVED" || nextStatus === "REJECTED") {
        setSuccess(
          nextStatus === "APPROVED"
            ? "Request approved successfully."
            : "Request rejected successfully.",
        );
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoadingStatus(null);
    }
  }

  const canSubmit =
    (userRole === "ADMIN" || (userRole === "CREATOR" && isOwner)) &&
    currentStatus === "DRAFT";
  const canCancel =
    (userRole === "ADMIN" || (userRole === "CREATOR" && isOwner)) &&
    (currentStatus === "DRAFT" || currentStatus === "SUBMITTED");
  const canReview =
    (userRole === "ADMIN" || userRole === "REVIEWER") &&
    currentStatus === "SUBMITTED";

  if (!canSubmit && !canCancel && !canReview) {
    return null;
  }

  if (isSuspended) {
    return (
      <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Your account is suspended. You cannot submit, review, or cancel
        requests.
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {success}
        </div>
      )}

      {canReview && (
        <div>
          <label
            htmlFor="reviewDescription"
            className="block text-sm font-medium text-slate-700"
          >
            Review Description
          </label>
          <textarea
            id="reviewDescription"
            name="reviewDescription"
            rows={3}
            value={reviewDescription}
            onChange={(e) => setReviewDescription(e.target.value)}
            placeholder="Explain your approval or rejection decision..."
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
          />
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {canSubmit && (
          <button
            type="button"
            disabled={loadingStatus !== null}
            onClick={() => handleTransition("SUBMITTED")}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingStatus === "SUBMITTED"
              ? "Submitting..."
              : "Submit Request"}
          </button>
        )}

        {canReview && (
          <>
            <button
              type="button"
              disabled={loadingStatus !== null}
              onClick={() => handleTransition("APPROVED")}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingStatus === "APPROVED"
                ? "Approving..."
                : "Approve Request"}
            </button>
            <button
              type="button"
              disabled={loadingStatus !== null}
              onClick={() => handleTransition("REJECTED")}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingStatus === "REJECTED" ? "Rejecting..." : "Reject Request"}
            </button>
          </>
        )}

        {canCancel && (
          <button
            type="button"
            disabled={loadingStatus !== null}
            onClick={() => handleTransition("CANCELLED")}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loadingStatus === "CANCELLED"
              ? "Cancelling..."
              : "Cancel Request"}
          </button>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ActivityList } from "@/components/activity-list";
import { AppNavbar } from "@/components/app-navbar";
import { RequestActions } from "@/components/request-actions";
import { ReviseRequestForm } from "@/components/revise-request-form";
import { uuidSchema } from "@/lib/validations/request";
import { getCurrentUser } from "@/services/auth.service";
import { getRequestById } from "@/services/request.service";

export const dynamic = "force-dynamic";

export default async function RequestDetailPage(context: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await context.params;
  const parsedId = uuidSchema.safeParse(id);
  if (!parsedId.success) {
    notFound();
  }

  const result = await getRequestById(user, parsedId.data);
  if (!result.ok) {
    if (result.status === 404 || result.status === 403) {
      notFound();
    }
    return (
      <main className="mx-auto max-w-3xl px-6 py-12">
        <p className="text-sm text-red-700">{result.error}</p>
      </main>
    );
  }

  const { request, activities } = result.data;
  const reviewCycles = activities.filter(
    (a) => a.action === "APPROVED" || a.action === "REJECTED",
  );
  const canRevise =
    request.status === "REJECTED" &&
    request.created_by === user.id &&
    user.account_status !== "SUSPENDED";

  return (
    <div className="min-h-screen bg-slate-50">
      <AppNavbar user={user} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/dashboard"
        className="inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        ← Back to dashboard
      </Link>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold text-slate-900 sm:text-2xl">
              {request.title}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Created by {request.creator_name} ·{" "}
              {new Date(request.created_at).toLocaleString()}
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
            {request.status}
          </span>
        </div>

        <p className="mt-4 break-words whitespace-pre-wrap text-sm text-slate-700">
          {request.description}
        </p>

        {request.review_description && (
          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Review Decision ({request.status})
              </p>
              {request.reviewed_at && (
                <p className="text-xs text-slate-500">
                  {new Date(request.reviewed_at).toLocaleString()}
                </p>
              )}
            </div>
            {request.reviewer_name && (
              <p className="mt-1 text-xs text-slate-600">
                Reviewed by:{" "}
                <span className="font-medium text-slate-900">
                  {request.reviewer_name}
                </span>
              </p>
            )}
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800">
              {request.review_description}
            </p>
          </div>
        )}

        <RequestActions
          requestId={request.id}
          currentStatus={request.status}
          userRole={user.role}
          isOwner={request.created_by === user.id}
          isSuspended={user.account_status === "SUSPENDED"}
        />

        {canRevise && (
          <ReviseRequestForm
            requestId={request.id}
            initialTitle={request.title}
            initialDescription={request.description}
            previousRejectionReason={request.review_description}
          />
        )}
      </section>

      {reviewCycles.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">
            Review History
          </h2>
          <ul className="mt-4 space-y-3">
            {reviewCycles.map((cycle, index) => (
              <li
                key={cycle.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    Cycle #{index + 1}: {cycle.action}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(cycle.created_at).toLocaleString()}
                  </span>
                </div>
                {cycle.performer_name && (
                  <p className="mt-1 text-xs text-slate-600">
                    Reviewed by: {cycle.performer_name}
                  </p>
                )}
                {cycle.review_description && (
                  <p className="mt-1 break-words text-sm text-slate-800">
                    {cycle.review_description}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ActivityList
        title="Activity"
        items={activities}
        emptyMessage="No activity recorded."
      />
      </main>
    </div>
  );
}

import Link from "next/link";
import type { RequestWithUsers } from "@/types/database";

interface RequestListTableProps {
  title: string;
  requests: RequestWithUsers[];
  emptyMessage: string;
  showCreator?: boolean;
  showReviewInfo?: boolean;
}

export function RequestListTable({
  title,
  requests,
  emptyMessage,
  showCreator = false,
  showReviewInfo = false,
}: RequestListTableProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>

      {requests.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">{emptyMessage}</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="pb-2 pr-4 font-medium">Title</th>
                {showCreator && <th className="pb-2 pr-4 font-medium">Creator</th>}
                <th className="pb-2 pr-4 font-medium">Status</th>
                <th className="pb-2 pr-4 font-medium">Created</th>
                {showReviewInfo && (
                  <th className="pb-2 font-medium">Reviewed</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((req) => (
                <tr key={req.id}>
                  <td className="py-3 pr-4">
                    <Link
                      href={`/requests/${req.id}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {req.title}
                    </Link>
                    {showReviewInfo && req.review_description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        Review: {req.review_description}
                      </p>
                    )}
                  </td>
                  {showCreator && (
                    <td className="py-3 pr-4 text-slate-600">
                      {req.creator_name}
                    </td>
                  )}
                  <td className="whitespace-nowrap py-3 pr-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {req.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 text-xs text-slate-500">
                    {new Date(req.created_at).toLocaleDateString()}
                  </td>
                  {showReviewInfo && (
                    <td className="whitespace-nowrap py-3 text-xs text-slate-500">
                      {req.reviewed_at
                        ? new Date(req.reviewed_at).toLocaleDateString()
                        : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

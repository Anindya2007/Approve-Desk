import type { RequestActivityRow } from "@/types/database";

type ActivityItem = RequestActivityRow & { request_title?: string };

interface ActivityListProps {
  title: string;
  items: ActivityItem[];
  emptyMessage: string;
}

export function ActivityList({
  title,
  items,
  emptyMessage,
}: ActivityListProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">{emptyMessage}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="border-b border-slate-100 pb-3 text-sm last:border-b-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-words text-slate-800">
                  {item.request_title && (
                    <>
                      <span className="font-medium">{item.request_title}</span>{" "}
                      —{" "}
                    </>
                  )}
                  <span className="font-medium">{item.action}</span>
                  {item.previous_status
                    ? ` (${item.previous_status} → ${item.new_status})`
                    : ` (${item.new_status})`}
                  {item.performer_name ? ` by ${item.performer_name}` : ""}
                </span>
                <span className="shrink-0 text-xs text-slate-500">
                  {new Date(item.created_at).toLocaleString()}
                </span>
              </div>
              {item.review_description && (
                <p className="mt-1 break-words text-xs text-slate-600">
                  Review note: {item.review_description}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

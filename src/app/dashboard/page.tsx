import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { getCurrentUser } from "@/services/auth.service";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Welcome, {user.full_name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {user.email} · Role: <span className="font-medium">{user.role}</span>
          </p>
        </div>

        <LogoutButton />
      </div>
    </main>
  );
}

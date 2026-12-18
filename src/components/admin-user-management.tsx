"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AccountStatus, UserProfile } from "@/types/database";

interface AdminUserManagementProps {
  currentAdminId: string;
  users: UserProfile[];
}

export function AdminUserManagement({
  currentAdminId,
  users,
}: AdminUserManagementProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  async function handleRoleChange(
    user: UserProfile,
    newRole: "CREATOR" | "REVIEWER",
  ) {
    const confirmed = window.confirm(
      `Change ${user.full_name} (${user.email}) from ${user.role} to ${newRole}?`,
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setBusyUserId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to update user role.");
        return;
      }

      setSuccess(`Updated ${user.full_name} to ${newRole}.`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleStatusChange(
    user: UserProfile,
    newStatus: AccountStatus,
  ) {
    const actionLabel = newStatus === "SUSPENDED" ? "suspend" : "restore";
    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} access for ${user.full_name} (${user.email})?`,
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    setBusyUserId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountStatus: newStatus }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Unable to update account status.");
        return;
      }

      setSuccess(
        `${newStatus === "SUSPENDED" ? "Suspended" : "Restored"} ${user.full_name}.`,
      );
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">User Management</h2>
      <p className="mt-1 text-sm text-slate-600">
        Promote users to Reviewer, revert to Creator, or suspend/restore creator
        access.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {success}
        </div>
      )}

      {users.length === 0 ? (
        <p className="mt-4 text-sm text-slate-600">
          No registered users found.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="pb-2 pr-4 font-medium">Full Name</th>
              <th className="pb-2 pr-4 font-medium">Email</th>
              <th className="pb-2 pr-4 font-medium">User ID</th>
              <th className="pb-2 pr-4 font-medium">Role</th>
              <th className="pb-2 pr-4 font-medium">Registered</th>
              <th className="pb-2 pr-4 font-medium">Status</th>
              <th className="pb-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
              const isBusy = busyUserId === u.id;

              return (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    {u.full_name}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-500">
                    {u.id.slice(0, 8)}…
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        u.account_status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {u.account_status}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedUser(
                            selectedUser?.id === u.id ? null : u,
                          )
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {selectedUser?.id === u.id ? "Hide" : "Details"}
                      </button>

                      {isSelf || u.role === "ADMIN" ? (
                        <span className="self-center text-xs text-slate-400">
                          Protected
                        </span>
                      ) : (
                        <>
                          {u.role === "CREATOR" ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRoleChange(u, "REVIEWER")}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Make Reviewer
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRoleChange(u, "CREATOR")}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Make Creator
                            </button>
                          )}

                          {u.account_status === "ACTIVE" ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(u, "SUSPENDED")}
                              className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(u, "ACTIVE")}
                              className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                            >
                              Restore
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}

      {selectedUser && (
        <div className="mt-4 break-words rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">User Details</p>
          <p className="mt-1">Full Name: {selectedUser.full_name}</p>
          <p className="break-all">Email: {selectedUser.email}</p>
          <p className="break-all font-mono text-xs">
            User ID: {selectedUser.id}
          </p>
          <p>Role: {selectedUser.role}</p>
          <p>Account Status: {selectedUser.account_status}</p>
          <p>
            Registered: {new Date(selectedUser.created_at).toLocaleString()}
          </p>
        </div>
      )}
    </section>
  );
}

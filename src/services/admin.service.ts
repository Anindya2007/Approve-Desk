import type { PoolClient } from "pg";
import { getPool } from "@/lib/db";
import type { SafeUserProfile } from "@/services/auth.service";
import type {
  AccountStatus,
  AdminActivityRow,
  UserProfile,
} from "@/types/database";

type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

function serializeUser(row: UserProfile): UserProfile {
  return {
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  };
}

function serializeAdminActivity(row: AdminActivityRow): AdminActivityRow {
  return {
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  };
}

export async function listUsersForAdmin(
  adminUser: SafeUserProfile,
): Promise<ServiceResult<UserProfile[]>> {
  if (adminUser.role !== "ADMIN") {
    return { ok: false, error: "Forbidden.", status: 403 };
  }

  try {
    const pool = getPool();
    const result = await pool.query<UserProfile>(
      `select id, full_name, email, role, account_status, created_at
       from users
       order by created_at desc`,
    );
    return { ok: true, data: result.rows.map(serializeUser) };
  } catch (err) {
    console.error("Failed to list users:", err);
    return { ok: false, error: "Unable to load users.", status: 500 };
  }
}

export async function listAdminActivity(
  adminUser: SafeUserProfile,
): Promise<ServiceResult<AdminActivityRow[]>> {
  if (adminUser.role !== "ADMIN") {
    return { ok: false, error: "Forbidden.", status: 403 };
  }

  try {
    const pool = getPool();
    const result = await pool.query<AdminActivityRow>(
      `select
         a.id,
         a.performed_by,
         a.affected_user_id,
         a.action,
         a.previous_value,
         a.new_value,
         a.created_at,
         actor.full_name as performer_name,
         target.full_name as affected_user_name,
         target.email as affected_user_email
       from admin_activity a
       join users actor on actor.id = a.performed_by
       join users target on target.id = a.affected_user_id
       order by a.created_at desc
       limit 100`,
    );
    return { ok: true, data: result.rows.map(serializeAdminActivity) };
  } catch (err) {
    console.error("Failed to list admin activity:", err);
    return {
      ok: false,
      error: "Unable to load administrative activity.",
      status: 500,
    };
  }
}

async function lockTargetUserForAdmin(
  client: PoolClient,
  targetUserId: string,
): Promise<UserProfile | null> {
  const result = await client.query<UserProfile>(
    `select id, full_name, email, role, account_status, created_at
     from users
     where id = $1
     for update`,
    [targetUserId],
  );
  return result.rows[0] ?? null;
}

export async function updateUserRole(
  adminUser: SafeUserProfile,
  targetUserId: string,
  newRole: "CREATOR" | "REVIEWER",
): Promise<ServiceResult<UserProfile>> {
  if (adminUser.role !== "ADMIN") {
    return { ok: false, error: "Forbidden.", status: 403 };
  }

  if (targetUserId === adminUser.id) {
    return {
      ok: false,
      error: "Administrators cannot change their own role.",
      status: 400,
    };
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const existing = await lockTargetUserForAdmin(client, targetUserId);
    if (!existing) {
      await client.query("rollback");
      return { ok: false, error: "User not found.", status: 404 };
    }

    if (existing.role === "ADMIN") {
      await client.query("rollback");
      return {
        ok: false,
        error: "Administrator roles cannot be modified here.",
        status: 400,
      };
    }

    if (existing.role === newRole) {
      await client.query("rollback");
      return { ok: true, data: serializeUser(existing) };
    }

    const updatedResult = await client.query<UserProfile>(
      `update users
       set role = $1
       where id = $2
       returning id, full_name, email, role, account_status, created_at`,
      [newRole, existing.id],
    );

    await client.query(
      `insert into admin_activity (performed_by, affected_user_id, action, previous_value, new_value)
       values ($1, $2, 'ROLE_CHANGED', $3, $4)`,
      [adminUser.id, existing.id, existing.role, newRole],
    );

    await client.query("commit");
    return { ok: true, data: serializeUser(updatedResult.rows[0]) };
  } catch (err) {
    await client.query("rollback");
    console.error("Failed to update user role:", err);
    return { ok: false, error: "Unable to update user role.", status: 500 };
  } finally {
    client.release();
  }
}

export async function updateUserAccountStatus(
  adminUser: SafeUserProfile,
  targetUserId: string,
  newStatus: AccountStatus,
): Promise<ServiceResult<UserProfile>> {
  if (adminUser.role !== "ADMIN") {
    return { ok: false, error: "Forbidden.", status: 403 };
  }

  if (targetUserId === adminUser.id) {
    return {
      ok: false,
      error: "Administrators cannot suspend their own account.",
      status: 400,
    };
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const existing = await lockTargetUserForAdmin(client, targetUserId);
    if (!existing) {
      await client.query("rollback");
      return { ok: false, error: "User not found.", status: 404 };
    }

    if (existing.account_status === newStatus) {
      await client.query("rollback");
      return { ok: true, data: serializeUser(existing) };
    }

    const updatedResult = await client.query<UserProfile>(
      `update users
       set account_status = $1
       where id = $2
       returning id, full_name, email, role, account_status, created_at`,
      [newStatus, existing.id],
    );

    // Immediately invalidate any active sessions when suspending an account.
    if (newStatus === "SUSPENDED") {
      await client.query(`delete from public."session" where "userId" = $1`, [
        existing.id,
      ]);
    }

    const action =
      newStatus === "SUSPENDED" ? "USER_SUSPENDED" : "USER_RESTORED";
    await client.query(
      `insert into admin_activity (performed_by, affected_user_id, action, previous_value, new_value)
       values ($1, $2, $3, $4, $5)`,
      [adminUser.id, existing.id, action, existing.account_status, newStatus],
    );

    await client.query("commit");
    return { ok: true, data: serializeUser(updatedResult.rows[0]) };
  } catch (err) {
    await client.query("rollback");
    console.error("Failed to update account status:", err);
    return {
      ok: false,
      error: "Unable to update account status.",
      status: 500,
    };
  } finally {
    client.release();
  }
}

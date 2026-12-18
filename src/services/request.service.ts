import type { PoolClient } from "pg";
import { getPool } from "@/lib/db";
import type { CreateRequestInput } from "@/lib/validations/request";
import type { SafeUserProfile } from "@/services/auth.service";
import type {
  RequestAction,
  RequestActivityRow,
  RequestRow,
  RequestStatus,
  RequestWithUsers,
  UserRole,
} from "@/types/database";

export type { RequestRow, RequestWithUsers, RequestActivityRow };

type ServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

interface TransitionRule {
  allowedRoles: UserRole[];
  action: RequestAction;
}

const TRANSITION_RULES: Partial<
  Record<RequestStatus, Partial<Record<RequestStatus, TransitionRule>>>
> = {
  DRAFT: {
    SUBMITTED: { allowedRoles: ["CREATOR", "ADMIN"], action: "SUBMITTED" },
    CANCELLED: { allowedRoles: ["CREATOR", "ADMIN"], action: "CANCELLED" },
  },
  SUBMITTED: {
    APPROVED: { allowedRoles: ["REVIEWER", "ADMIN"], action: "APPROVED" },
    REJECTED: { allowedRoles: ["REVIEWER", "ADMIN"], action: "REJECTED" },
    CANCELLED: { allowedRoles: ["CREATOR", "ADMIN"], action: "CANCELLED" },
  },
};

function serializeRequest(row: RequestRow): RequestRow {
  return {
    ...row,
    reviewed_at: row.reviewed_at
      ? new Date(row.reviewed_at).toISOString()
      : null,
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  };
}

function serializeRequestWithUsers(row: RequestWithUsers): RequestWithUsers {
  return {
    ...serializeRequest(row),
    creator_name: row.creator_name,
    reviewer_name: row.reviewer_name ?? null,
  };
}

function serializeActivity(row: RequestActivityRow): RequestActivityRow {
  return {
    ...row,
    created_at: new Date(row.created_at).toISOString(),
  };
}

const REQUEST_SELECT_WITH_USERS = `
  select
    r.id,
    r.title,
    r.description,
    r.status,
    r.created_by,
    r.review_description,
    r.reviewed_by,
    r.reviewed_at,
    r.created_at,
    r.updated_at,
    creator.full_name as creator_name,
    reviewer.full_name as reviewer_name
  from requests r
  join users creator on creator.id = r.created_by
  left join users reviewer on reviewer.id = r.reviewed_by
`;

/**
 * Creates a new DRAFT request and its initial CREATED activity record atomically.
 */
export async function createRequest(
  user: SafeUserProfile,
  input: CreateRequestInput,
): Promise<ServiceResult<RequestRow>> {
  if (user.account_status === "SUSPENDED") {
    return {
      ok: false,
      error: "Your account is suspended. You cannot create requests.",
      status: 403,
    };
  }

  if (user.role !== "CREATOR" && user.role !== "ADMIN") {
    return {
      ok: false,
      error: "Only creators or admins can create requests.",
      status: 403,
    };
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const insertRequest = await client.query<RequestRow>(
      `insert into requests (title, description, status, created_by)
       values ($1, $2, 'DRAFT', $3)
       returning id, title, description, status, created_by, review_description, reviewed_by, reviewed_at, created_at, updated_at`,
      [input.title, input.description, user.id],
    );

    const created = insertRequest.rows[0];
    await client.query(
      `insert into request_activity (request_id, performed_by, action, previous_status, new_status)
       values ($1, $2, 'CREATED', null, 'DRAFT')`,
      [created.id, user.id],
    );

    await client.query("commit");
    return { ok: true, data: serializeRequest(created) };
  } catch (err) {
    await client.query("rollback");
    console.error("Failed to create request:", err);
    return { ok: false, error: "Unable to create request.", status: 500 };
  } finally {
    client.release();
  }
}

/**
 * Lists requests visible to the logged-in user based on their database role.
 */
export async function listRequests(
  user: SafeUserProfile,
): Promise<ServiceResult<RequestWithUsers[]>> {
  try {
    const pool = getPool();

    if (user.role === "CREATOR") {
      const result = await pool.query<RequestWithUsers>(
        `${REQUEST_SELECT_WITH_USERS}
         where r.created_by = $1
         order by r.created_at desc`,
        [user.id],
      );
      return { ok: true, data: result.rows.map(serializeRequestWithUsers) };
    }

    if (user.role === "REVIEWER") {
      // Reviewers see submitted requests awaiting review and requests they have reviewed.
      const result = await pool.query<RequestWithUsers>(
        `${REQUEST_SELECT_WITH_USERS}
         where r.status = 'SUBMITTED' or r.reviewed_by = $1
         order by r.created_at desc`,
        [user.id],
      );
      return { ok: true, data: result.rows.map(serializeRequestWithUsers) };
    }

    const result = await pool.query<RequestWithUsers>(
      `${REQUEST_SELECT_WITH_USERS}
       order by r.created_at desc`,
    );
    return { ok: true, data: result.rows.map(serializeRequestWithUsers) };
  } catch (err) {
    console.error("Failed to list requests:", err);
    return { ok: false, error: "Unable to load requests.", status: 500 };
  }
}

/**
 * Loads a single request (with creator/reviewer names) and its activity history.
 */
export async function getRequestById(
  user: SafeUserProfile,
  requestId: string,
): Promise<
  ServiceResult<{
    request: RequestWithUsers;
    activities: RequestActivityRow[];
  }>
> {
  try {
    const pool = getPool();
    const reqResult = await pool.query<RequestWithUsers>(
      `${REQUEST_SELECT_WITH_USERS}
       where r.id = $1
       limit 1`,
      [requestId],
    );

    const request = reqResult.rows[0];
    if (!request) {
      return { ok: false, error: "Request not found.", status: 404 };
    }

    if (user.role === "CREATOR" && request.created_by !== user.id) {
      return { ok: false, error: "Forbidden.", status: 403 };
    }

    if (
      user.role === "REVIEWER" &&
      request.status !== "SUBMITTED" &&
      request.reviewed_by !== user.id
    ) {
      return { ok: false, error: "Forbidden.", status: 403 };
    }

    const actResult = await pool.query<RequestActivityRow>(
      `select
         a.id,
         a.request_id,
         a.performed_by,
         a.action,
         a.previous_status,
         a.new_status,
         a.review_description,
         a.created_at,
         u.full_name as performer_name
       from request_activity a
       left join users u on u.id = a.performed_by
       where a.request_id = $1
       order by a.created_at asc`,
      [request.id],
    );

    return {
      ok: true,
      data: {
        request: serializeRequestWithUsers(request),
        activities: actResult.rows.map(serializeActivity),
      },
    };
  } catch (err) {
    console.error("Failed to fetch request:", err);
    return { ok: false, error: "Unable to load request.", status: 500 };
  }
}

async function lockRequestById(client: PoolClient, requestId: string) {
  const result = await client.query<
    Pick<RequestRow, "id" | "status" | "created_by">
  >(
    `select id, status, created_by
     from requests
     where id = $1
     for update`,
    [requestId],
  );
  return result.rows[0] ?? null;
}

/**
 * Atomically transitions a request's status and records the activity entry.
 * Uses SELECT ... FOR UPDATE inside a transaction to prevent race conditions.
 */
export async function transitionRequestStatus(
  user: SafeUserProfile,
  requestId: string,
  nextStatus: Exclude<RequestStatus, "DRAFT">,
  reviewDescription?: string,
): Promise<ServiceResult<RequestRow>> {
  if (user.account_status === "SUSPENDED") {
    return {
      ok: false,
      error: "Your account is suspended. You cannot modify requests.",
      status: 403,
    };
  }

  const isDecision = nextStatus === "APPROVED" || nextStatus === "REJECTED";
  const cleanedDescription = reviewDescription?.trim() || null;

  if (isDecision && (!cleanedDescription || cleanedDescription.length < 3)) {
    return {
      ok: false,
      error:
        "Review description is required (at least 3 characters) when approving or rejecting.",
      status: 400,
    };
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const existing = await lockRequestById(client, requestId);
    if (!existing) {
      await client.query("rollback");
      return { ok: false, error: "Request not found.", status: 404 };
    }

    // Approved requests are permanent and can never be changed by any role.
    if (existing.status === "APPROVED") {
      await client.query("rollback");
      return {
        ok: false,
        error: "Approved requests are final and cannot be changed.",
        status: 400,
      };
    }

    if (user.role === "CREATOR" && existing.created_by !== user.id) {
      await client.query("rollback");
      return { ok: false, error: "Forbidden.", status: 403 };
    }

    const rule = TRANSITION_RULES[existing.status]?.[nextStatus];
    if (!rule) {
      await client.query("rollback");
      return {
        ok: false,
        error: `Invalid status transition from ${existing.status} to ${nextStatus}.`,
        status: 400,
      };
    }

    if (!rule.allowedRoles.includes(user.role)) {
      await client.query("rollback");
      return {
        ok: false,
        error: `Your role (${user.role}) cannot transition a request from ${existing.status} to ${nextStatus}.`,
        status: 403,
      };
    }

    const updatedResult = isDecision
      ? await client.query<RequestRow>(
          `update requests
           set status = $1,
               review_description = $2,
               reviewed_by = $3,
               reviewed_at = now(),
               updated_at = now()
           where id = $4
           returning id, title, description, status, created_by, review_description, reviewed_by, reviewed_at, created_at, updated_at`,
          [nextStatus, cleanedDescription, user.id, existing.id],
        )
      : await client.query<RequestRow>(
          `update requests
           set status = $1,
               updated_at = now()
           where id = $2
           returning id, title, description, status, created_by, review_description, reviewed_by, reviewed_at, created_at, updated_at`,
          [nextStatus, existing.id],
        );

    const updated = updatedResult.rows[0];
    await client.query(
      `insert into request_activity (request_id, performed_by, action, previous_status, new_status, review_description)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        updated.id,
        user.id,
        rule.action,
        existing.status,
        nextStatus,
        isDecision ? cleanedDescription : null,
      ],
    );

    // Create an in-app notification for the request's creator inside the same transaction.
    if (isDecision && cleanedDescription) {
      const message =
        nextStatus === "APPROVED"
          ? `Your request '${updated.title}' has been approved.`
          : `Your request '${updated.title}' has been rejected. Please review the feedback and revise your request.`;

      await client.query(
        `insert into notifications (user_id, request_id, message, type, reviewer_name, review_description)
         values ($1, $2, $3, $4, $5, $6)`,
        [
          updated.created_by,
          updated.id,
          message,
          nextStatus,
          user.full_name,
          cleanedDescription,
        ],
      );
    }

    await client.query("commit");
    return { ok: true, data: serializeRequest(updated) };
  } catch (err) {
    await client.query("rollback");
    console.error("Failed to transition request status:", err);
    return {
      ok: false,
      error: "Unable to update request status.",
      status: 500,
    };
  } finally {
    client.release();
  }
}

/**
 * Allows the original creator to revise a REJECTED request back to DRAFT
 * with updated title/description, preserving all previous review history.
 */
export async function reviseRejectedRequest(
  user: SafeUserProfile,
  requestId: string,
  input: CreateRequestInput,
): Promise<ServiceResult<RequestRow>> {
  if (user.account_status === "SUSPENDED") {
    return {
      ok: false,
      error: "Your account is suspended. You cannot revise requests.",
      status: 403,
    };
  }

  const client = await getPool().connect();
  try {
    await client.query("begin");

    const existing = await lockRequestById(client, requestId);
    if (!existing) {
      await client.query("rollback");
      return { ok: false, error: "Request not found.", status: 404 };
    }

    // Only the original creator can revise their own rejected request.
    if (existing.created_by !== user.id) {
      await client.query("rollback");
      return {
        ok: false,
        error: "Only the original creator can revise this request.",
        status: 403,
      };
    }

    if (existing.status === "APPROVED") {
      await client.query("rollback");
      return {
        ok: false,
        error: "Approved requests are final and cannot be revised.",
        status: 400,
      };
    }

    if (existing.status !== "REJECTED") {
      await client.query("rollback");
      return {
        ok: false,
        error: "Only rejected requests can be revised.",
        status: 400,
      };
    }

    const updatedResult = await client.query<RequestRow>(
      `update requests
       set title = $1,
           description = $2,
           status = 'DRAFT',
           updated_at = now()
       where id = $3
       returning id, title, description, status, created_by, review_description, reviewed_by, reviewed_at, created_at, updated_at`,
      [input.title, input.description, existing.id],
    );

    const updated = updatedResult.rows[0];
    await client.query(
      `insert into request_activity (request_id, performed_by, action, previous_status, new_status)
       values ($1, $2, 'REVISED', 'REJECTED', 'DRAFT')`,
      [updated.id, user.id],
    );

    await client.query("commit");
    return { ok: true, data: serializeRequest(updated) };
  } catch (err) {
    await client.query("rollback");
    console.error("Failed to revise request:", err);
    return { ok: false, error: "Unable to revise request.", status: 500 };
  } finally {
    client.release();
  }
}

export async function getReviewerStats(userId: string) {
  const pool = getPool();
  const result = await pool.query<{
    total_submitted: string;
    pending_count: string;
    approved_by_me: string;
    rejected_by_me: string;
  }>(
    `select
       count(*) filter (where status in ('SUBMITTED', 'APPROVED', 'REJECTED')) as total_submitted,
       count(*) filter (where status = 'SUBMITTED') as pending_count,
       count(*) filter (where status = 'APPROVED' and reviewed_by = $1) as approved_by_me,
       count(*) filter (where status = 'REJECTED' and reviewed_by = $1) as rejected_by_me
     from requests`,
    [userId],
  );
  const row = result.rows[0];
  return {
    totalSubmitted: Number(row?.total_submitted ?? 0),
    pendingCount: Number(row?.pending_count ?? 0),
    approvedByMe: Number(row?.approved_by_me ?? 0),
    rejectedByMe: Number(row?.rejected_by_me ?? 0),
  };
}

export async function getAdminOverviewStats() {
  const pool = getPool();
  const [userStats, reqStats] = await Promise.all([
    pool.query<{
      total_users: string;
      total_creators: string;
      total_reviewers: string;
    }>(`
      select
        count(*) as total_users,
        count(*) filter (where role = 'CREATOR') as total_creators,
        count(*) filter (where role = 'REVIEWER') as total_reviewers
      from users
    `),
    pool.query<{
      total_requests: string;
      pending_requests: string;
      approved_requests: string;
      rejected_requests: string;
      cancelled_requests: string;
    }>(`
      select
        count(*) as total_requests,
        count(*) filter (where status = 'SUBMITTED') as pending_requests,
        count(*) filter (where status = 'APPROVED') as approved_requests,
        count(*) filter (where status = 'REJECTED') as rejected_requests,
        count(*) filter (where status = 'CANCELLED') as cancelled_requests
      from requests
    `),
  ]);

  const u = userStats.rows[0];
  const r = reqStats.rows[0];
  return {
    totalUsers: Number(u?.total_users ?? 0),
    totalCreators: Number(u?.total_creators ?? 0),
    totalReviewers: Number(u?.total_reviewers ?? 0),
    totalRequests: Number(r?.total_requests ?? 0),
    pendingRequests: Number(r?.pending_requests ?? 0),
    approvedRequests: Number(r?.approved_requests ?? 0),
    rejectedRequests: Number(r?.rejected_requests ?? 0),
    cancelledRequests: Number(r?.cancelled_requests ?? 0),
  };
}

export async function getAllRequestActivitiesForAdmin(): Promise<
  (RequestActivityRow & { request_title: string })[]
> {
  const pool = getPool();
  const result = await pool.query<
    RequestActivityRow & { request_title: string }
  >(
    `select
       a.id,
       a.request_id,
       a.performed_by,
       a.action,
       a.previous_status,
       a.new_status,
       a.review_description,
       a.created_at,
       u.full_name as performer_name,
       r.title as request_title
     from request_activity a
     join requests r on r.id = a.request_id
     left join users u on u.id = a.performed_by
     order by a.created_at desc
     limit 100`,
  );
  return result.rows.map((row) => ({
    ...serializeActivity(row),
    request_title: row.request_title,
  }));
}

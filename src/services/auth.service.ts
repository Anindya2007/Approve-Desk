import { headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { getPool } from "@/lib/db";
import type { LoginInput, SignupInput } from "@/lib/validations/auth";
import type { AccountStatus, UserRole } from "@/types/database";

export interface SafeUserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  account_status: AccountStatus;
}

export type AuthServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "body" in err) {
    const body = (err as { body?: { message?: string } }).body;
    if (body?.message) return body.message;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

async function findProfileById(id: string): Promise<SafeUserProfile | null> {
  const pool = getPool();
  const result = await pool.query<SafeUserProfile>(
    `select id, email, full_name, role, account_status
     from public.users
     where id = $1
     limit 1`,
    [id],
  );
  return result.rows[0] ?? null;
}

/**
 * Registers a new user via Better Auth and returns their CREATOR profile from public.users.
 */
export async function signupUser(
  input: SignupInput,
): Promise<
  AuthServiceResult<{
    user: SafeUserProfile;
    message: string;
  }>
> {
  try {
    const result = await getAuth().api.signUpEmail({
      body: {
        name: input.fullName,
        email: input.email,
        password: input.password,
      },
      headers: await headers(),
    });

    const profile = await findProfileById(result.user.id);
    if (!profile) {
      return {
        ok: false,
        error: "Account created, but application profile could not be loaded.",
        status: 500,
      };
    }

    return {
      ok: true,
      data: {
        user: profile,
        message: "Account created successfully.",
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: getErrorMessage(err, "Unable to create account."),
      status: 400,
    };
  }
}

/**
 * Authenticates a user with Better Auth email/password and loads their public.users profile.
 */
export async function loginUser(
  input: LoginInput,
): Promise<AuthServiceResult<{ user: SafeUserProfile }>> {
  let userId: string;
  try {
    const result = await getAuth().api.signInEmail({
      body: {
        email: input.email,
        password: input.password,
      },
      headers: await headers(),
    });
    userId = result.user.id;
  } catch (err) {
    return {
      ok: false,
      error: getErrorMessage(err, "Invalid email or password."),
      status: 401,
    };
  }

  let profile: SafeUserProfile | null = null;
  try {
    profile = await findProfileById(userId);
  } catch (err) {
    console.error("Profile lookup failed:", err);
    await getAuth().api.signOut({ headers: await headers() });
    return {
      ok: false,
      error: "Unable to load your application profile. Please try again later.",
      status: 500,
    };
  }

  if (!profile) {
    await getAuth().api.signOut({ headers: await headers() });
    return {
      ok: false,
      error:
        "Your application profile is missing. Please contact an administrator.",
      status: 404,
    };
  }

  // Suspended accounts cannot log in.
  if (profile.account_status === "SUSPENDED") {
    await getAuth().api.signOut({ headers: await headers() });
    return {
      ok: false,
      error: "Your account has been suspended. Please contact an administrator.",
      status: 403,
    };
  }

  return {
    ok: true,
    data: {
      user: profile,
    },
  };
}

/**
 * Signs out the current user and clears the Better Auth HTTP-only session cookie.
 */
export async function logoutUser(): Promise<AuthServiceResult<null>> {
  try {
    await getAuth().api.signOut({ headers: await headers() });
    return { ok: true, data: null };
  } catch (err) {
    return {
      ok: false,
      error: getErrorMessage(err, "Unable to sign out."),
      status: 500,
    };
  }
}

/**
 * Verifies the current Better Auth session on the server and returns the
 * user's authoritative profile and role from public.users, or null.
 */
// Cache per-request so multiple Server Components in the same render pass
// share one session + profile lookup without caching stale data across requests.
export const getCurrentUser = cache(async (): Promise<SafeUserProfile | null> => {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  try {
    const profile = await findProfileById(session.user.id);
    // Reject active sessions belonging to suspended accounts.
    if (!profile || profile.account_status === "SUSPENDED") {
      return null;
    }
    return profile;
  } catch (err) {
    console.error("Current user profile lookup failed:", err);
    return null;
  }
});

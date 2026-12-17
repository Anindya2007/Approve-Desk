import { createClient } from "@/lib/supabase/server";
import type { LoginInput, SignupInput } from "@/lib/validations/auth";
import type { UserRole } from "@/types/database.types";

export interface SafeUserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
}

export type AuthServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

/**
 * Registers a new user via Supabase Auth and ensures a CREATOR profile in public.users.
 * Never accepts a role from client input.
 */
export async function signupUser(
  input: SignupInput,
  emailRedirectTo?: string,
): Promise<
  AuthServiceResult<{
    user: SafeUserProfile | null;
    requiresEmailConfirmation: boolean;
    message: string;
  }>
> {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
      },
      ...(emailRedirectTo ? { emailRedirectTo } : {}),
    },
  });

  if (error) {
    return { ok: false, error: error.message, status: 400 };
  }

  if (!data.user) {
    return {
      ok: false,
      error: "Unable to create account. Please try again.",
      status: 500,
    };
  }

  // When email confirmation is enabled, session is null until the user confirms.
  // The database trigger on auth.users creates the public.users CREATOR row automatically.
  if (!data.session) {
    return {
      ok: true,
      data: {
        user: null,
        requiresEmailConfirmation: true,
        message:
          "Account created. Please check your email to confirm your account before logging in.",
      },
    };
  }

  // When email confirmation is disabled, verify or create the CREATOR profile.
  const { data: existingProfile } = await supabase
    .from("users")
    .select("id, email, full_name, role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (existingProfile) {
    return {
      ok: true,
      data: {
        user: existingProfile,
        requiresEmailConfirmation: false,
        message: "Account created successfully.",
      },
    };
  }

  const { data: insertedProfile, error: insertError } = await supabase
    .from("users")
    .insert({
      id: data.user.id,
      full_name: input.fullName,
      email: data.user.email ?? input.email,
      role: "CREATOR",
    })
    .select("id, email, full_name, role")
    .single();

  if (insertError || !insertedProfile) {
    return {
      ok: false,
      error:
        "Account created, but your application profile could not be initialized.",
      status: 500,
    };
  }

  return {
    ok: true,
    data: {
      user: insertedProfile,
      requiresEmailConfirmation: false,
      message: "Account created successfully.",
    },
  };
}

/**
 * Authenticates a user with email/password and loads their public.users profile.
 * Never returns access or refresh tokens; @supabase/ssr manages cookies.
 */
export async function loginUser(
  input: LoginInput,
): Promise<AuthServiceResult<{ user: SafeUserProfile }>> {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error || !data.user || !data.session) {
    return {
      ok: false,
      error: error?.message || "Invalid email or password.",
      status: 401,
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id, email, full_name, role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Profile lookup failed:", {
      code: profileError.code,
      message: profileError.message,
    });
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "Unable to load your application profile. Please try again later.",
      status: 500,
    };
  }

  if (!profile) {
    await supabase.auth.signOut();
    return {
      ok: false,
      error:
        "Your application profile is missing. Please contact an administrator.",
      status: 404,
    };
  }

  return {
    ok: true,
    data: {
      user: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
      },
    },
  };
}

/**
 * Signs out the current user and clears Supabase SSR session cookies.
 */
export async function logoutUser(): Promise<AuthServiceResult<null>> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return { ok: false, error: error.message, status: 500 };
  }

  return { ok: true, data: null };
}

/**
 * Verifies the current authenticated user on the server via supabase.auth.getUser()
 * and returns their safe application profile from public.users, or null.
 */
export async function getCurrentUser(): Promise<SafeUserProfile | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id, email, full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Current user profile lookup failed:", {
      code: profileError.code,
      message: profileError.message,
    });
    return null;
  }

  if (!profile) {
    return null;
  }

  return {
    id: profile.id,
    email: profile.email,
    full_name: profile.full_name,
    role: profile.role,
  };
}

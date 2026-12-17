import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../../types/database.types.js";

/**
 * Creates a Supabase client for use in Client Components and browser code.
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables.",
    );
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseKey);
}

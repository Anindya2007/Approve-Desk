import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getPool } from "@/lib/db";

const globalForAuth = globalThis as unknown as {
  betterAuth: ReturnType<typeof createBetterAuth> | undefined;
};

function createBetterAuth() {
  return betterAuth({
    database: getPool(),
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 72,
    },
    rateLimit: {
      enabled: true,
    },
    advanced: {
      // Generate UUIDs so Better Auth user IDs match public.users(id) directly.
      database: {
        generateId: () => crypto.randomUUID(),
      },
      useSecureCookies: process.env.NODE_ENV === "production",
    },
    databaseHooks: {
      user: {
        create: {
          // Every public signup automatically gets the CREATOR role in public.users.
          // ADMIN and REVIEWER roles can only be assigned directly in the database.
          after: async (user) => {
            const pool = getPool();
            try {
              await pool.query(
                `insert into public.users (id, full_name, email, role)
                 values ($1, $2, $3, 'CREATOR'::"UserRole")
                 on conflict (id) do nothing`,
                [user.id, user.name, user.email.toLowerCase()],
              );
            } catch (err) {
              // Clean up the Better Auth user if profile creation fails so no orphan remains.
              await pool
                .query(`delete from public."user" where id = $1`, [user.id])
                .catch(() => undefined);
              throw err;
            }
          },
        },
      },
    },
    // nextCookies() must stay last so Better Auth reads/writes Next.js HTTP-only cookies.
    plugins: [nextCookies()],
  });
}

// Lazily create Better Auth once so `next build` does not require runtime DB env vars.
export function getAuth() {
  if (globalForAuth.betterAuth) {
    return globalForAuth.betterAuth;
  }

  const instance = createBetterAuth();
  if (process.env.NODE_ENV !== "production") {
    globalForAuth.betterAuth = instance;
  }
  return instance;
}

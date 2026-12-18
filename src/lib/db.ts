import "server-only";
import { Pool } from "pg";

// Store the pool on globalThis in development so Next.js hot reloads
// do not open a new connection pool on every file save.
const globalForPool = globalThis as unknown as {
  pgPool: Pool | undefined;
};

// Create one reusable PostgreSQL connection pool for Neon.
// Reusing the pool avoids opening a new TCP/SSL connection for every query.
export function getPool(): Pool {
  if (globalForPool.pgPool) {
    return globalForPool.pgPool;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: true },
  });

  if (process.env.NODE_ENV !== "production") {
    globalForPool.pgPool = pool;
  }

  return pool;
}

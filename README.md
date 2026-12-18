# RequestHub

RequestHub is a full-stack request management and approval workflow application built with **Next.js (App Router)**, **TypeScript**, **Better Auth**, **Neon PostgreSQL**, and **Tailwind CSS**.

Users can sign up, create requests as drafts, submit them for review, and—depending on their role—approve, reject, or cancel them while every action is recorded in an activity timeline.

---

## Technology Stack

- **Next.js 16 (App Router) & React 19** — Pages, layouts, Server Components, and API Route Handlers.
- **TypeScript** — Type safety across UI, services, and database rows.
- **Tailwind CSS v4** — Utility-first styling.
- **Better Auth (`better-auth`)** — Email/password signup, login, logout, and HTTP-only cookie sessions.
- **Neon PostgreSQL + `pg`** — Serverless PostgreSQL database accessed via one reusable connection pool.
- **Zod** — Runtime validation for API request bodies and forms.

---

## Architecture Overview

```mermaid
flowchart LR
  Browser["Browser (React UI)"] -->|fetch /api/*| Routes["Next.js API Routes"]
  Routes -->|Zod validation| Validation["src/lib/validations/*"]
  Routes -->|Business logic| Services["src/services/*"]
  Services -->|Verify session| Auth["Better Auth (src/lib/auth.ts)"]
  Services -->|Parameterized SQL| Pool["pg Pool (src/lib/db.ts)"]
  Pool -->|SSL| Neon["Neon PostgreSQL"]
```

- **UI (`src/app/`, `src/components/`)**: Renders pages and forms; never talks to PostgreSQL directly.
- **API Route Handlers (`src/app/api/`)**: Validate JSON input with Zod, verify the logged-in user, call a service, and return JSON with an HTTP status code.
- **Services (`src/services/`)**: Contain all business rules, role checks, and SQL transactions.
- **Database (`src/lib/db.ts`)**: Holds one reusable `pg.Pool` (server-only).
- **Authentication (`src/lib/auth.ts`)**: Configures Better Auth and links new users to `public.users`.

---

## Project Folder Structure

```text
├── migrations/
│   ├── 001_better_auth_tables.sql   # Better Auth tables (user, session, account, verification)
│   └── 002_application_tables.sql   # Enums + users, requests, request_activity tables
├── scripts/
│   └── migrate.mjs                  # Runs pending SQL migrations in order
├── src/
│   ├── app/
│   │   ├── (auth)/login/page.tsx    # Login page
│   │   ├── (auth)/signup/page.tsx   # Signup page
│   │   ├── api/auth/                # Better Auth + signup/login/logout/me routes
│   │   ├── api/requests/            # Request CRUD & status transition routes
│   │   ├── dashboard/page.tsx       # Role-aware dashboard (server-protected)
│   │   ├── requests/[id]/page.tsx   # Request details & activity timeline
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/                  # Reusable UI components
│   ├── lib/
│   │   ├── auth.ts                  # Better Auth server configuration
│   │   ├── auth-client.ts           # Better Auth React client
│   │   ├── db.ts                    # Server-only Neon pg.Pool
│   │   └── validations/             # Zod schemas
│   ├── services/
│   │   ├── auth.service.ts          # Signup, login, logout, getCurrentUser
│   │   └── request.service.ts       # Request CRUD, workflow rules, SQL transactions
│   ├── types/
│   │   └── database.ts              # Shared TypeScript types matching SQL tables
│   └── proxy.ts                     # Redirects unauthenticated /dashboard & /requests visits
├── .env.example
└── package.json
```

---

## Database Tables & Relationships

1. **Better Auth tables** (`user`, `session`, `account`, `verification`): Managed by Better Auth for credentials, password hashes, and session tokens. `user.id` is generated as a UUID.
2. **`users`**: Stores application profiles, roles, and account access (`id` UUID primary key matching `user.id`, `full_name`, `email`, `role` `UserRole`, `account_status` `AccountStatus` `ACTIVE`/`SUSPENDED`, `created_at`).
3. **`requests`**: Stores requests (`id` UUID, `title`, `description`, `status` `RequestStatus`, `created_by` FK → `users(id)`, `review_description`, `reviewed_by` FK → `users(id)`, `reviewed_at`, `created_at`, `updated_at`).
4. **`request_activity`**: Audit log (`id` UUID, `request_id` FK → `requests(id)`, `performed_by` FK → `users(id)`, `action` `RequestAction`, `previous_status`, `new_status`, `review_description`, `created_at`).
5. **`admin_activity`**: Administrative audit log (`id` UUID, `performed_by` FK → `users(id)`, `affected_user_id` FK → `users(id)`, `action`, `previous_value`, `new_value`, `created_at`).

---

## Authentication Flow

1. A user submits the form on `/signup` (`POST /api/auth/signup`).
2. Better Auth creates a row in `"user"` and `"account"` (with a hashed password).
3. Better Auth's `databaseHooks.user.create.after` hook inserts a matching row in `public.users` with the **same UUID** and `role = 'CREATOR'`. If profile creation fails, the hook cleans up the `"user"` row so no orphaned account remains.
4. On `/login` (`POST /api/auth/login`), Better Auth verifies the password and sets an **HTTP-only session cookie**.
5. On protected pages and API routes, `getCurrentUser()` reads the Better Auth session from request headers and loads the user's authoritative `role` from `public.users`.

---

## Roles, Dashboards & Permissions

Each role gets a dedicated dashboard on `/dashboard`, enforced on the server:

- **ADMIN**: Overview statistics (8 metrics), create drafts, view all requests, approve/reject with a required `Review Description`, cancel requests before approval, view request & admin activity histories, and manage users (promote to `REVIEWER`, revert to `CREATOR`, suspend/restore access — protected against self-modification).
- **CREATOR**: Creator statistics (6 metrics), create drafts, view only own requests, submit `DRAFT`s, cancel `DRAFT`/`SUBMITTED` requests, and view read-only review decisions & descriptions. Suspended creators cannot create or submit requests.
- **REVIEWER**: Reviewer statistics (4 metrics), view `SUBMITTED` requests, approve/reject with a required `Review Description`, and view their own review history (`Approved by Me`, `Rejected by Me`, `Review History`).

---

## Request Workflow

```text
DRAFT ──(Creator/Admin submits)──▶ SUBMITTED ──(Reviewer/Admin approves)──▶ APPROVED
  │                                    │
  │ (Creator/Admin cancels)            ├──(Reviewer/Admin rejects)──▶ REJECTED
  ▼                                    │
CANCELLED ◀────────────────────────────┘ (Creator/Admin cancels)
```

Every status change runs inside a PostgreSQL transaction (`BEGIN` → `SELECT ... FOR UPDATE` row lock → `UPDATE requests` → `INSERT INTO request_activity` → `COMMIT`). This prevents race conditions and guarantees status updates and activity history stay in sync.

---

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/signup` | Register a new `CREATOR` account |
| `POST` | `/api/auth/login` | Sign in and set HTTP-only session cookie |
| `POST` | `/api/auth/logout` | Sign out and clear session cookie |
| `GET` | `/api/auth/me` | Return current safe user profile |
| `GET` | `/api/requests` | List requests allowed for current user's role |
| `POST` | `/api/requests` | Create a new `DRAFT` request |
| `GET` | `/api/requests/[id]` | Get request details and activity timeline |
| `PATCH` | `/api/requests/[id]/status` | Transition status (requires `reviewDescription` for `APPROVED`/`REJECTED`) |
| `GET` | `/api/admin/users` | List all users (Admin only) |
| `PATCH` | `/api/admin/users/[id]/role` | Change user role between `CREATOR` and `REVIEWER` (Admin only) |
| `PATCH` | `/api/admin/users/[id]/status` | Suspend or restore a user (`ACTIVE` / `SUSPENDED`, Admin only) |

---

## Neon Setup & Migrations

1. Copy `.env.example` to `.env.local` and set your Neon connection string and Better Auth values:

```env
DATABASE_URL=postgresql://<user>:<password>@<neon-pooler-host>/<db>?sslmode=require
BETTER_AUTH_SECRET=<at-least-32-random-characters>
BETTER_AUTH_URL=http://localhost:3000
```

2. Run the SQL migrations against Neon:

```bash
npm run db:migrate
```

*(Note: Neon is a fresh standalone database; previous Supabase projects/data are separate.)*

---

## Running Locally

```bash
npm install
npm run db:migrate
npm run dev
```

Open `http://localhost:3000`.

---

## Creating Three Test Users & Promoting Roles

1. Open `http://localhost:3000/signup` and register three accounts (all three start with `CREATOR` role):
   - Account 1 (for Admin)
   - Account 2 (for Reviewer)
   - Account 3 (remains `CREATOR`)
2. Promote the first two users in your **Neon SQL Editor** (or `psql`):

```sql
update users
set role = 'ADMIN'
where email = 'YOUR_ADMIN_EMAIL';

update users
set role = 'REVIEWER'
where email = 'YOUR_REVIEWER_EMAIL';
```

---

## Build & Verification Commands

```bash
npm run typecheck
npm run lint
npx next build --webpack
```

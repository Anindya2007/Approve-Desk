# Approve Desk

Approve Desk is a role-based request management application built with Next.js, TypeScript, and Supabase. Creators save and submit requests; Reviewers approve or reject submitted requests.

## Requirements

- Node.js 20.9 or newer and npm
- A Supabase project with email/password authentication enabled

## Local setup

1. Install packages with `npm install`.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the Supabase project settings.
3. Apply the SQL migration in `supabase/migrations/` to the project.
4. Create users in Supabase Authentication, then provision each user's profile in the SQL editor. Use the Auth user's UUID as `id`, and assign the `Creator` or `Reviewer` role:

   ```sql
   insert into public.profiles (id, full_name, email, role)
   values ('<auth-user-uuid>', '<full-name>', '<email>', 'Creator');
   ```

   Repeat with `Reviewer` for reviewer accounts. Roles are provisioned by an administrator; users cannot change their own roles.
5. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000).

## Request workflow

| Current status | Action | Next status |
| --- | --- | --- |
| Draft | Submit | Submitted |
| Draft | Cancel | Cancelled |
| Submitted | Cancel | Cancelled |
| Submitted | Approve | Approved |
| Submitted | Reject | Rejected |

The API authenticates every request using the Supabase session and checks the user's profile role. Row-level security restricts record access and an atomic database function checks and applies each transition. Terminal requests cannot be transitioned again.

## Commands

- `npm run dev` — start the development server
- `npm run typecheck` — run TypeScript checks
- `npm test` — run workflow tests
- `npm run build` — create a production build
- `npm start` — serve the production build

Do not commit `.env.local` or place private credentials in client code. The anon key is intended for browser use and database access is constrained by row-level security.

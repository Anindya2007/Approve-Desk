-- Grant schema usage and least-privilege table access on public.users.
-- Tables created outside Supabase Studio (e.g., via earlier Prisma migrations)
-- do not automatically grant privileges to the authenticated role.
-- RLS policies on public.users still restrict rows to the owner's auth.uid().
grant usage on schema public to anon, authenticated;
grant select, insert on table public.users to authenticated;

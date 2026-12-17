-- Enable Row Level Security on public.users
alter table public.users enable row level security;

-- Allow authenticated users to read their own profile
drop policy if exists "Users can view their own profile" on public.users;
create policy "Users can view their own profile"
  on public.users
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Allow authenticated users to insert their own CREATOR profile only
drop policy if exists "Users can insert their own CREATOR profile" on public.users;
create policy "Users can insert their own CREATOR profile"
  on public.users
  for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and role = 'CREATOR'::public."UserRole"
  );

-- Automatically create a CREATOR profile in public.users when a new auth user signs up.
-- This ensures profile creation succeeds even when email confirmation is enabled.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'CREATOR'::public."UserRole"
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Restrict trigger function execution so it is not directly callable via Data API
revoke execute on function public.handle_new_user() from public, anon, authenticated;

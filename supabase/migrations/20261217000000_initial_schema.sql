create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('Creator', 'Reviewer')),
  created_at timestamptz not null default now()
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 5000),
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'approved', 'rejected', 'cancelled')),
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index requests_created_by_created_at_idx on public.requests (created_by, created_at desc);
create index requests_submitted_created_at_idx on public.requests (created_at desc) where status = 'submitted';

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger requests_set_updated_at
before update on public.requests
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.requests enable row level security;

create policy "Users can read their own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "Creators can create their own drafts"
on public.requests for insert to authenticated
with check (
  created_by = (select auth.uid())
  and status = 'draft'
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'Creator'
  )
);

create policy "Users can read permitted requests"
on public.requests for select to authenticated
using (
  created_by = (select auth.uid())
  or (
    status = 'submitted'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'Reviewer'
    )
  )
);

create policy "Creators can submit or cancel their requests"
on public.requests for update to authenticated
using (
  created_by = (select auth.uid())
  and status in ('draft', 'submitted')
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'Creator'
  )
)
with check (
  created_by = (select auth.uid())
  and status in ('submitted', 'cancelled')
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'Creator'
  )
);

create policy "Reviewers can decide submitted requests"
on public.requests for update to authenticated
using (
  status = 'submitted'
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'Reviewer'
  )
)
with check (
  status in ('approved', 'rejected')
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'Reviewer'
  )
);

create function public.transition_request(p_request_id uuid, p_action text)
returns public.requests
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_role text;
  v_request public.requests;
  v_next_status text;
begin
  select p.role into v_role
  from public.profiles p
  where p.id = (select auth.uid());

  if v_role is null then
    raise exception 'Authenticated application profile required' using errcode = '42501';
  end if;

  select r.* into v_request
  from public.requests r
  where r.id = p_request_id
  for update;

  if not found then
    raise exception 'Request not found or not accessible' using errcode = 'P0002';
  end if;

  if v_role = 'Creator' and v_request.created_by = (select auth.uid()) then
    if v_request.status = 'draft' and p_action = 'submit' then
      v_next_status := 'submitted';
    elsif v_request.status in ('draft', 'submitted') and p_action = 'cancel' then
      v_next_status := 'cancelled';
    end if;
  elsif v_role = 'Reviewer' and v_request.status = 'submitted' then
    if p_action = 'approve' then
      v_next_status := 'approved';
    elsif p_action = 'reject' then
      v_next_status := 'rejected';
    end if;
  end if;

  if v_next_status is null then
    raise exception 'Invalid request transition' using errcode = '23514';
  end if;

  update public.requests
  set status = v_next_status
  where id = p_request_id
  returning * into v_request;

  return v_request;
end;
$$;

revoke all on function public.transition_request(uuid, text) from public, anon;
grant execute on function public.transition_request(uuid, text) to authenticated;

grant select on public.profiles to authenticated;
grant select, insert on public.requests to authenticated;
grant update (status) on public.requests to authenticated;

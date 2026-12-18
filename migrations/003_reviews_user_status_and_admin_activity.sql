-- Add account_status to users, review fields to requests/request_activity, and admin_activity table.

create type "AccountStatus" as enum ('ACTIVE', 'SUSPENDED');

alter table users
  add column if not exists account_status "AccountStatus" not null default 'ACTIVE';

alter table requests
  add column if not exists review_description text,
  add column if not exists reviewed_by uuid references users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

create index if not exists requests_reviewed_by_idx on requests(reviewed_by);

alter table request_activity
  add column if not exists review_description text;

-- Audit log for administrator user-management actions (role changes, suspensions, restorations).
create table if not exists admin_activity (
  id uuid primary key default gen_random_uuid(),
  performed_by uuid not null references users(id) on delete restrict,
  affected_user_id uuid not null references users(id) on delete restrict,
  action text not null,
  previous_value text not null,
  new_value text not null,
  created_at timestamptz not null default now()
);

create index if not exists admin_activity_affected_user_idx on admin_activity(affected_user_id);
create index if not exists admin_activity_created_at_idx on admin_activity(created_at desc);

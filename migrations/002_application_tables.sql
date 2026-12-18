-- Application enums and tables for RequestHub.

create type "UserRole" as enum ('ADMIN', 'CREATOR', 'REVIEWER');

create type "RequestStatus" as enum (
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'REJECTED',
  'CANCELLED'
);

create type "RequestAction" as enum (
  'CREATED',
  'SUBMITTED',
  'APPROVED',
  'REJECTED',
  'CANCELLED'
);

-- Application user profiles and roles.
-- Uses the same UUID as Better Auth's "user"."id" column.
create table users (
  id uuid primary key,
  full_name text not null,
  email text not null unique,
  role "UserRole" not null default 'CREATOR',
  created_at timestamptz not null default now()
);

-- Requests submitted by creators and reviewed by reviewers/admins.
create table requests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  status "RequestStatus" not null default 'DRAFT',
  created_by uuid not null references users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index requests_created_by_idx on requests(created_by);
create index requests_status_idx on requests(status);
create index requests_created_at_idx on requests(created_at desc);

-- Audit trail of every request creation and status change.
create table request_activity (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references requests(id) on delete cascade,
  performed_by uuid references users(id) on delete set null,
  action "RequestAction" not null,
  previous_status "RequestStatus",
  new_status "RequestStatus" not null,
  created_at timestamptz not null default now()
);

create index request_activity_request_id_idx on request_activity(request_id);
create index request_activity_created_at_idx on request_activity(created_at desc);

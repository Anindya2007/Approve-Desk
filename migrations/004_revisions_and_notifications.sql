-- Add REVISED action to RequestAction enum and create notifications table.

alter type "RequestAction" add value if not exists 'REVISED';

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  request_id uuid not null references requests(id) on delete cascade,
  message text not null,
  type text not null,
  reviewer_name text not null,
  review_description text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx
  on notifications(user_id, is_read, created_at desc);

create index if not exists notifications_request_id_idx
  on notifications(request_id);

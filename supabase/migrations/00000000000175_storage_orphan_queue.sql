-- Migration 175: storage_orphan_queue table
-- When Cloudinary deletion fails during listing/media deletion, the DB row is
-- deleted and the storage_path (Cloudinary public_id) is lost — orphaning the
-- binary permanently with no recovery path. This table captures failed deletions
-- for retry by a cron job (/api/cron/cleanup-storage-orphans).

create table if not exists storage_orphan_queue (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  provider text not null default 'cloudinary',
  entity_type text not null,
  entity_id uuid not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  last_error text,
  last_attempt_at timestamptz,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_storage_orphan_queue_pending
  on storage_orphan_queue (created_at)
  where resolved_at is null;

create index if not exists idx_storage_orphan_queue_unresolved
  on storage_orphan_queue (attempts)
  where resolved_at is null;

alter table storage_orphan_queue enable row level security;

create policy storage_orphan_queue_service_role_all
  on storage_orphan_queue
  for all
  to service_role
  using (true)
  with check (true);

comment on table storage_orphan_queue is
  'Tracks storage binaries (Cloudinary) that failed deletion. Processed by /api/cron/cleanup-storage-orphans. Rows are resolved when the binary is confirmed deleted or max_attempts is exceeded.';
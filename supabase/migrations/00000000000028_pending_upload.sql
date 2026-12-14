-- P4-003: pending_upload table for server-side path verification
-- Spec: §5.6.1 R5 (verify path ownership — not arbitrary storage_path)
-- Fix: F4.3

create table if not exists pending_upload (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  profile_id uuid not null references profile(id) on delete cascade,
  storage_path text not null unique,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  created_at timestamptz not null default now()
);

create index idx_pending_upload_listing on pending_upload(listing_id);
create index idx_pending_upload_expires on pending_upload(expires_at);

-- RLS: sellers can only see their own pending uploads
alter table pending_upload enable row level security;

create policy "seller read own pending uploads"
  on pending_upload for select
  to authenticated
  using (profile_id = current_profile_id());

create policy "seller insert own pending uploads"
  on pending_upload for insert
  to authenticated
  with check (profile_id = current_profile_id());

create policy "seller delete own pending uploads"
  on pending_upload for delete
  to authenticated
  using (profile_id = current_profile_id());

-- Cleanup expired pending uploads (called by cron or on access)
create or replace function cleanup_expired_pending_uploads()
returns void
language sql
security definer
set search_path = public
as $$
  delete from pending_upload where expires_at < now();
$$;
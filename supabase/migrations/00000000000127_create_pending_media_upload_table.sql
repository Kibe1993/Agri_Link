-- Migration 127: Create pending_media_upload table (tracks in-flight uploads awaiting confirmation)
-- Additive: does not modify or drop any existing table.

create table pending_media_upload (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('listing', 'service_offering', 'institutional_offering')),
  entity_id uuid not null,
  profile_id uuid not null references profile(id) on delete cascade,
  storage_path text not null unique,
  media_type text not null check (media_type in ('image', 'video', 'document')),
  storage_provider text not null,
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  created_at timestamptz not null default now()
);

create index idx_pending_media_upload_entity on pending_media_upload(entity_type, entity_id);
create index idx_pending_media_upload_expires on pending_media_upload(expires_at);
create index idx_pending_media_upload_profile on pending_media_upload(profile_id);

-- RLS: owner-scoped only
alter table pending_media_upload enable row level security;

create policy "owner select pending_media_upload"
  on pending_media_upload for select
  using (profile_id = current_profile_id());

create policy "owner insert pending_media_upload"
  on pending_media_upload for insert
  with check (profile_id = current_profile_id());

create policy "owner delete pending_media_upload"
  on pending_media_upload for delete
  using (profile_id = current_profile_id());

-- Cleanup function (mirrors existing cleanup_expired_pending_uploads)
create or replace function cleanup_expired_pending_media_uploads()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from pending_media_upload where expires_at < now();
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

grant execute on function cleanup_expired_pending_media_uploads() to authenticated;
revoke execute on function cleanup_expired_pending_media_uploads() from public;
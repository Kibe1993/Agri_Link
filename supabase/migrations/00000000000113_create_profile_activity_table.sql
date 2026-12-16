-- Migration 113: Create profile_activity table with RLS
-- Stores optional multi-select descriptive activities per profile.
-- These are descriptive only — NO capabilities or permissions granted.

create table if not exists profile_activity (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  activity activity_label_enum not null,
  created_at timestamptz not null default now(),
  unique (profile_id, activity)
);

create index if not exists idx_profile_activity_profile on profile_activity(profile_id);

-- RLS: owner can manage own activities; public can read (for visitor profile view)
alter table profile_activity enable row level security;

drop policy if exists "owner manage profile activities" on profile_activity;
create policy "owner manage profile activities"
  on profile_activity for all
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());

drop policy if exists "public read profile activities" on profile_activity;
create policy "public read profile activities"
  on profile_activity for select
  to anon, authenticated
  using (true);

comment on table profile_activity is
  'Optional multi-select descriptive activities per profile. No permissions granted. Editable in profile settings.';
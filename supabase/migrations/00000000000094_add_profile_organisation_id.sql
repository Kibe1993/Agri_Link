-- Add organisation_id to profile (optional primary org for dashboard routing).
-- Dependencies: migration 75 (organisation table).
-- This is optional — membership is authoritative via organisation_member,
-- but this column enables quick dashboard routing without a join.
-- Backward compatible: existing profiles keep organisation_id = null.
-- Rollback: ALTER TABLE profile DROP COLUMN organisation_id.

alter table profile
  add column if not exists organisation_id uuid references organisation(id) on delete set null;

create index if not exists idx_profile_organisation on profile(organisation_id);

comment on column profile.organisation_id is 'Optional primary organisation for quick dashboard routing. Membership is authoritative via organisation_member table. When null, the user has no primary organisation (backward compatible).';
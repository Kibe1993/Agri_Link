-- Link business_profile to organisation (additive, nullable organisation_id).
-- Dependencies: migration 75 (organisation table exists).
-- Backward compatible: existing records keep organisation_id = null.
-- Rollback: ALTER TABLE business_profile DROP COLUMN organisation_id.

alter table business_profile
  add column if not exists organisation_id uuid references organisation(id) on delete set null;

create index if not exists idx_business_profile_organisation
  on business_profile(organisation_id);

comment on column business_profile.organisation_id is 'Optional link to an organisation. When set, the business profile belongs to the organisation (multi-member). When null, the business profile is individually owned (backward compatible).';
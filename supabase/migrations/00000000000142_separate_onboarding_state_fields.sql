-- Migration 142: Separate onboarding state fields + backfill
--
-- Replaces the ambiguous onboarding_completed / commercial_onboarding_completed pattern
-- with distinct, documented state fields per §5.2.4 (State Separation):
--   - profile_completed: personal profile completion (Stage 2)
--   - first_listing_onboarding_completed: marketplace participation onboarding (Stage 3)
--   - marketplace_participation_categories: JSONB array of selected activities
--
-- Old fields are deprecated in comments but retained for backward compatibility.
-- No columns dropped, no data lost. Forward-only, additive.

-- 1. Add canonical state fields.
alter table public.profile
  add column if not exists profile_completed boolean not null default false,
  add column if not exists first_listing_onboarding_completed boolean not null default false,
  add column if not exists marketplace_participation_categories jsonb not null default '[]'::jsonb,
  add column if not exists profile_completed_at timestamptz,
  add column if not exists first_listing_onboarding_at timestamptz,
  add column if not exists agricultural_operating_location text,
  add column if not exists first_name text,
  add column if not exists last_name text,
  add column if not exists whatsapp_number text,
  add column if not exists alternative_contact_number text,
  add column if not exists preferred_language text;

-- 2. Backfill profile_completed from onboarding_completed.
update public.profile
  set profile_completed = true,
      profile_completed_at = updated_at
  where onboarding_completed = true;

-- 3. Backfill first_listing_onboarding_completed from commercial_onboarding_completed.
update public.profile
  set first_listing_onboarding_completed = true,
      first_listing_onboarding_at = updated_at
  where commercial_onboarding_completed = true;

-- 4. Backfill marketplace_participation_categories from profile_activity.
update public.profile p
  set marketplace_participation_categories = (
    select coalesce(jsonb_agg(pa.activity), '[]'::jsonb)
    from profile_activity pa
    where pa.profile_id = p.id
  )
  where p.first_listing_onboarding_completed = true
    and p.marketplace_participation_categories = '[]'::jsonb;

-- 5. Document each new field.
comment on column public.profile.profile_completed is
  'Stage 2 state: true when personal profile completion onboarding is done (name, photo, phone, county, sub-county). Distinct from first_listing_onboarding_completed per §5.2.4.';
comment on column public.profile.first_listing_onboarding_completed is
  'Stage 3 state: true when first-listing onboarding (marketplace participation) is done. Independent from profile_completed per §5.2.4.';
comment on column public.profile.marketplace_participation_categories is
  'JSONB array of marketplace participation categories selected during Stage 3 onboarding. e.g. ["sell_produce","sell_livestock"]. Does not grant permissions — descriptive only.';
comment on column public.profile.profile_completed_at is
  'Timestamp when profile_completed was set to true. NULL if not yet completed.';
comment on column public.profile.first_listing_onboarding_at is
  'Timestamp when first_listing_onboarding_completed was set to true. NULL if not yet completed.';
comment on column public.profile.agricultural_operating_location is
  'Optional free-text description of agricultural operating location (farm, ranch, business premises). Collected during Stage 2.';
comment on column public.profile.first_name is
  'User first name. Collected during Stage 2 personal profile completion.';
comment on column public.profile.last_name is
  'User last name. Collected during Stage 2 personal profile completion.';
comment on column public.profile.whatsapp_number is
  'Optional WhatsApp contact number. Collected during Stage 2.';
comment on column public.profile.alternative_contact_number is
  'Optional alternative contact number. Collected during Stage 2.';
comment on column public.profile.preferred_language is
  'Optional preferred language for communications. Collected during Stage 2.';

-- 6. Deprecate old fields (retain for backward compatibility during transition).
comment on column public.profile.onboarding_completed is
  'DEPRECATED: use profile_completed instead. Retained for backward compatibility during transition. Will be removed in a future migration.';
comment on column public.profile.commercial_onboarding_completed is
  'DEPRECATED: use first_listing_onboarding_completed instead. Retained for backward compatibility during transition. Will be removed in a future migration.';

-- 7. Index for fast lookup of completed profiles.
create index if not exists idx_profile_completed
  on public.profile(profile_completed) where profile_completed = true;

create index if not exists idx_profile_first_listing_onboarding
  on public.profile(first_listing_onboarding_completed) where first_listing_onboarding_completed = true;
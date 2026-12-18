-- Migration 143: Fix profile_public view with username, profile_description, profile_completed
--
-- Root cause: Migration 105 created profile_public view without username and profile_description
-- columns. getPublicProfile() needs these columns to resolve /profile/[username] routes.
-- The view must expose them for anon access since the public read RLS policy on the
-- profile table was dropped in migration 105.
--
-- Fix: Recreate the view with the additional columns and re-grant SELECT to anon/authenticated.

-- 1. Recreate profile_public view with all required columns.
--    Must DROP first because CREATE OR REPLACE cannot rename columns (SQLSTATE 42P16).
drop view if exists public.profile_public cascade;
create view public.profile_public as
select
  id,
  username,
  full_name,
  profile_image_url,
  profile_description,
  county_id,
  locality,
  account_type,
  is_active,
  profile_completed,
  created_at
from public.profile
where is_active = true;

-- 2. Re-grant SELECT (grants are dropped when view is dropped/recreated).
grant select on public.profile_public to anon, authenticated;

-- 3. Recreate business_profile_public view with verification_status for consistency.
drop view if exists public.business_profile_public cascade;
create view public.business_profile_public as
select
  bp.id,
  bp.profile_id,
  bp.business_name,
  bp.business_description,
  bp.business_logo_url,
  bp.business_location,
  bp.business_type,
  bp.verification_status,
  bp.created_at
from business_profile bp
join profile p on p.id = bp.profile_id
where p.is_active = true;

-- 4. Re-grant SELECT on business view.
grant select on public.business_profile_public to anon, authenticated;

comment on view public.profile_public is
  'PII-safe view for public profile reads. Exposes only safe columns for active profiles. Used by getPublicProfile() for /profile/[username] routes. Anon and authenticated can SELECT.';
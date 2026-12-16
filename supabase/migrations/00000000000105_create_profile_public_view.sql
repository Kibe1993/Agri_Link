-- Security: create PII-safe profile view and restrict public profile reads (DB-5, DB-6).
--
-- Root cause: The "public read active profiles" RLS policy (migration 15) allows
-- anyone (including anon) to read ALL columns of active profiles, exposing PII
-- (phone_number, email, clerk_user_id, notification_preferences, etc.).
--
-- Fix:
--   1. Create profile_public view exposing only safe columns for active profiles.
--   2. Drop the "public read active profiles" policy from the profile table.
--   3. Grant SELECT on profile_public to anon and authenticated.
--   4. Keep "user read own profile" policy — users can read their own full profile.
--   5. Service role bypasses RLS and can read all columns directly.
--
-- Frontend code that reads seller profiles should use profile_public view.
-- The view is security_definer by default (bypasses underlying table RLS),
-- so grants on the view control access, not RLS on the profile table.

-- 1. Create PII-safe view.
create or replace view profile_public as
select
  id,
  full_name,
  profile_image_url,
  county_id,
  locality,
  account_type,
  is_active,
  created_at
from profile
where is_active = true;

-- 2. Drop the broad public read policy from the profile table.
drop policy if exists "public read active profiles" on profile;

-- 3. Grant SELECT on the view to anon and authenticated.
--    The view only exposes safe columns and only for active profiles.
grant select on profile_public to anon, authenticated;

-- 4. Also create a business_profile_public view with safe columns.
create or replace view business_profile_public as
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

-- Drop the broad public read policy from business_profile.
drop policy if exists "public read business profiles for active sellers" on business_profile;

-- Grant SELECT on the business view to anon and authenticated.
grant select on business_profile_public to anon, authenticated;
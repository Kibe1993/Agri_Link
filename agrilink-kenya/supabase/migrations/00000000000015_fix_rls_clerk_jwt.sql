-- Fix RLS to use Clerk JWT (auth.jwt() ->> 'sub') instead of auth.uid()::text.
--
-- Root cause (F1.1–F1.4): The native Clerk-Supabase integration does not set
-- auth.uid() because there is no Supabase Auth session — Clerk is the sole
-- identity provider. The Clerk-issued JWT is forwarded to Supabase via the
-- Authorization header (see src/lib/supabase/authenticated.ts). RLS must
-- therefore use auth.jwt() ->> 'sub' to resolve the Clerk user id.
--
-- The notification migration (00000000000013) already used the correct
-- auth.jwt() ->> 'sub' pattern; this migration brings the rest of the schema
-- in line with that canonical approach.
--
-- This migration:
--   1. Rewrites current_profile_id() to use auth.jwt() ->> 'sub'
--   2. Adds is_admin() helper for JWT-based admin role check
--   3. Updates profile RLS policies to use auth.jwt() ->> 'sub' directly
--   4. Adds public read policies for active profiles and business profiles
--      (required by seller profile page using the public anon client)

-- 1. Rewrite current_profile_id() to resolve the Clerk user id from the JWT.
create or replace function current_profile_id()
returns uuid
language sql
stable
security definer
as $$
  select id from profile where clerk_user_id = auth.jwt() ->> 'sub' limit 1;
$$;

-- 2. Add is_admin() helper.
--    Checks the 'is_admin' boolean claim in the Clerk JWT. The Clerk JWT
--    template named 'supabase' should include:
--      { "is_admin": "{{user.public_metadata.role === 'admin'}}" }
--    Returns false when the claim is absent or the JWT is not present.
create or replace function is_admin()
returns boolean
language sql
stable
security definer
as $$
  select coalesce(
    (auth.jwt() ->> 'is_admin')::boolean,
    false
  );
$$;

-- 3. Replace profile RLS policies that used auth.uid()::text.
drop policy if exists "user read own profile" on profile;
drop policy if exists "user update own profile" on profile;

create policy "user read own profile"
  on profile for select
  to authenticated
  using (clerk_user_id = auth.jwt() ->> 'sub');

create policy "user update own profile"
  on profile for update
  to authenticated
  using (clerk_user_id = auth.jwt() ->> 'sub')
  with check (clerk_user_id = auth.jwt() ->> 'sub');

-- 4. Public read policies for seller profile pages.
--    The seller page (src/app/sellers/[profileId]/page.tsx) and listing detail
--    page (src/app/listings/[slug]/page.tsx) read seller profiles and business
--    profiles using the public anon client. These policies allow anon and
--    authenticated users to read active profiles only.
create policy "public read active profiles"
  on profile for select
  using (is_active = true);

create policy "public read business profiles for active sellers"
  on business_profile for select
  using (
    exists (
      select 1 from profile
      where profile.id = business_profile.profile_id
        and profile.is_active = true
    )
  );
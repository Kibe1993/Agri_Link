-- Fix is_admin() to support all admin roles (super_admin, admin, moderator, support).
--
-- Root cause: The original is_admin() function (migration 15) checks a boolean
-- 'is_admin' claim in the Clerk JWT, which is set to true only when
-- role === 'admin'. Users with role 'super_admin', 'moderator', or 'support'
-- fail RLS checks on admin-only tables.
--
-- Fix: Update is_admin() to also check a new 'admin_role' text claim that
-- contains the role string. The Clerk JWT template named 'supabase' should
-- include:
--   { "admin_role": "{{user.public_metadata.role}}" }
-- The function returns true if admin_role is any of the four admin roles,
-- OR if the legacy boolean is_admin claim is true (backward compat).
--
-- Additionally, add is_super_admin() for super-admin-only operations.

create or replace function is_admin()
returns boolean
language sql
stable
security definer
as $$
  select
    coalesce(
      (auth.jwt() ->> 'is_admin')::boolean,
      false
    )
    or
    coalesce(
      auth.jwt() ->> 'admin_role',
      ''
    ) in ('super_admin', 'admin', 'moderator', 'support');
$$;

-- Add is_super_admin() for operations restricted to super_admin only.
create or replace function is_super_admin()
returns boolean
language sql
stable
security definer
as $$
  select
    coalesce(
      auth.jwt() ->> 'admin_role',
      ''
    ) = 'super_admin';
$$;
-- Migration 176: Make listing_select_excludes_soft_deleted RESTRICTIVE
-- Bug: The policy was PERMISSIVE (default), so it was ORed with other SELECT
-- policies on listing. Since "public read active listings" and "org member read
-- org listings" don't check deleted_at, soft-deleted listings with status='active'
-- were visible to everyone — the soft-delete was effectively bypassed.
--
-- As RESTRICTIVE, the policy is ANDed with all PERMISSIVE policies. This means:
--   - anon/non-owner: deleted_at IS NULL required → soft-deleted listings hidden
--   - owner: deleted_at IS NULL OR seller_profile_id = current_profile_id() →
--     owner can still see their own soft-deleted listings (for restore)
--
-- Applies to all roles (no TO clause) so anon is protected too.
-- current_profile_id() returns NULL for anon (no JWT), so the owner check is
-- safely falsy for anon.

drop policy if exists "listing_select_excludes_soft_deleted" on listing;

create policy "listing_select_excludes_soft_deleted"
  on listing
  as restrictive
  for select
  using (
    deleted_at is null
    or seller_profile_id = current_profile_id()
  );

comment on policy "listing_select_excludes_soft_deleted" on listing is
  'RESTRICTIVE: soft-deleted listings (deleted_at IS NOT NULL) are hidden from all users except the owner. ANDed with PERMISSIVE SELECT policies so soft-delete cannot be bypassed via other policies.';
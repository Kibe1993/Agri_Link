-- Migration 131: Revoke EXECUTE on transition_listing_state_5d from PUBLIC/anon/authenticated
-- Fixes: SEC-001 (CRITICAL) — function defaulted to PUBLIC EXECUTE, allowing any user
-- to manipulate any listing's payment/verification/moderation/publication state.
--
-- What: Revokes EXECUTE from public, anon, and authenticated roles.
-- Why:  The function is SECURITY DEFINER and performs privileged state transitions.
--       Only the service layer (using service_role which bypasses RLS) should call it,
--       after verifying ownership and business rules.
-- Affects: transition_listing_state_5d function only.
-- Existing data: No data affected — metadata-only privilege change.
-- Downtime: None. REVOKE is instantaneous.
-- Rollback: grant execute on function transition_listing_state_5d(...) to authenticated;
-- Verify: has_function_privilege('anon', ..., 'execute') returns false.

revoke execute on function transition_listing_state_5d(
  uuid,
  payment_state_enum,
  entitlement_state_enum,
  verification_state_enum,
  text,
  publication_state_enum,
  uuid,
  text
) from public;

revoke execute on function transition_listing_state_5d(
  uuid,
  payment_state_enum,
  entitlement_state_enum,
  verification_state_enum,
  text,
  publication_state_enum,
  uuid,
  text
) from anon;

revoke execute on function transition_listing_state_5d(
  uuid,
  payment_state_enum,
  entitlement_state_enum,
  verification_state_enum,
  text,
  publication_state_enum,
  uuid,
  text
) from authenticated;
-- Security: revoke execute on security-sensitive RPCs from anon/authenticated/PUBLIC.
-- These functions are security definer and do not perform ownership checks internally.
-- They must only be called server-side via the service-role client.
--
-- Affected functions:
--   fulfil_payment(uuid)              — fulfils payments, transitions listings, adds credits
--   transition_listing_status(uuid, text, text, text) — transitions listing status without ownership check
--   consume_credit_atomic(uuid, uuid) — consumes credits for any profile_id
--   cleanup_expired_pending_uploads() — maintenance function
--
-- All server-side callers already use getSupabaseServiceRole(), so revoking
-- access from anon/authenticated/PUBLIC does not break application flows.

revoke execute on function fulfil_payment(uuid) from public, anon, authenticated;
revoke execute on function transition_listing_status(uuid, text, text, text) from public, anon, authenticated;
revoke execute on function consume_credit_atomic(uuid, uuid) from public, anon, authenticated;
revoke execute on function cleanup_expired_pending_uploads() from public, anon, authenticated;
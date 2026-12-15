-- Security: revoke execute on additional security-sensitive RPCs from anon/authenticated/PUBLIC.
-- These functions are security definer and either:
--   - do not perform ownership checks (promote_primary, promote_next_primary)
--   - are infrastructure-only (check_rate_limit)
--
-- All server-side callers use getSupabaseServiceRole(), so revoking
-- access from anon/authenticated/PUBLIC does not break application flows.

revoke execute on function check_rate_limit(text, text, integer, integer) from public, anon, authenticated;
revoke execute on function promote_primary(uuid, uuid) from public, anon, authenticated;
revoke execute on function promote_next_primary(uuid) from public, anon, authenticated;
-- Migration 135: Add explicit safe search_path to fulfil_payment and consume_credit_atomic
-- Fixes: H-04 (fulfil_payment), H-05 (consume_credit_atomic).
--
-- What: ALTER FUNCTION ... SET search_path = public, pg_catalog for both functions.
-- Why:  Both are SECURITY DEFINER without an explicit search_path. A malicious user with
--       CREATE privilege (or a future migration creating a hostile table in another schema)
--       could hijack unqualified table references.
-- Affects: 2 functions. No logic change — atomicity (FOR UPDATE / FOR UPDATE SKIP LOCKED)
--          and transaction behavior are preserved.
-- Existing data: No data affected.
-- Downtime: None. ALTER FUNCTION SET is metadata-only.
-- Rollback: alter function fulfil_payment(uuid) set search_path = public;
-- Verify: proconfig contains search_path=public,pg_catalog for both functions.

alter function fulfil_payment(uuid) set search_path = public, pg_catalog;
alter function consume_credit_atomic(uuid, uuid) set search_path = public, pg_catalog;
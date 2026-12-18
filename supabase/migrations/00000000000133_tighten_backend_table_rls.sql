-- Migration 133: Tighten RLS on backend-only tables to service_role
-- Fixes: SEC-003 (behavioural_event), SEC-004 (recommendation), SEC-005 (integration_audit_result),
--        SEC-006 (saved_search_match), H-03 (saved_search_match_queue).
--
-- What: Replaces INSERT/UPDATE policies that had `with check (true)` and no `to` clause
--       with policies restricted `to service_role`. Buyer read/dismiss policies preserved.
-- Why:  Without a `to` clause, policies apply to all roles (anon + authenticated + service_role).
--       Since service_role bypasses RLS, the open policies effectively granted write
--       access to anon and authenticated users on backend-only tables.
-- Affects: 5 tables. Buyer SELECT and buyer-dismiss UPDATE policies are preserved.
-- Existing data: No data affected — policy metadata only.
-- Downtime: None. Policy swap is instantaneous.
-- Rollback: Re-apply original policies from migrations 56/52/61/62/66.
-- Verify: anon/authenticated INSERT into any of these tables → RLS denial.

-- behavioural_event: restrict INSERT to service_role (buyer SELECT preserved)
drop policy if exists "service_role_write_events" on behavioural_event;
create policy "service_role_write_events"
  on behavioural_event for insert
  to service_role
  with check (true);

-- recommendation: restrict INSERT to service_role (buyer SELECT + buyer-dismiss UPDATE preserved)
drop policy if exists "service_role_write_recommendations" on recommendation;
create policy "service_role_write_recommendations"
  on recommendation for insert
  to service_role
  with check (true);

-- integration_audit_result: restrict INSERT to service_role (admin SELECT preserved via migration 100)
drop policy if exists "service_role_write_integration_audit" on integration_audit_result;
create policy "service_role_write_integration_audit"
  on integration_audit_result for insert
  to service_role
  with check (true);

-- saved_search_match: restrict INSERT and UPDATE to service_role (buyer SELECT preserved)
drop policy if exists "service_role_write_matches" on saved_search_match;
create policy "service_role_write_matches"
  on saved_search_match for insert
  to service_role
  with check (true);

drop policy if exists "service_role_update_matches" on saved_search_match;
create policy "service_role_update_matches"
  on saved_search_match for update
  to service_role
  using (true)
  with check (true);

-- saved_search_match_queue: restrict ALL operations to service_role
-- (was `for all using (true) with check (true)` with no `to` — any role could read/write/delete)
drop policy if exists "service_role_all_queue" on saved_search_match_queue;
create policy "service_role_all_queue"
  on saved_search_match_queue for all
  to service_role
  using (true)
  with check (true);
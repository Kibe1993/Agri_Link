-- Security: fix overly permissive RLS policies on audit_log and integration_audit_result.
--
-- audit_log: was "to authenticated using (true)" — any authenticated user could read
--   all audit logs via PostgREST, bypassing the service-layer admin check.
--
-- integration_audit_result: was "using (true)" — any role (including anon) could read
--   all integration audit results via PostgREST.
--
-- Both tables are admin-only. The is_admin() helper (migration 15) checks the
-- 'is_admin' boolean claim in the Clerk JWT.

drop policy if exists "admin read audit log" on audit_log;
create policy "admin read audit log"
  on audit_log for select
  to authenticated
  using (is_admin());

drop policy if exists "admin_read_integration_audit" on integration_audit_result;
create policy "admin_read_integration_audit"
  on integration_audit_result for select
  to authenticated
  using (is_admin());
-- Migration 162: Refactor consume_credit_and_publish to delegate to authorise_publication
-- The legacy RPC becomes a thin wrapper preserving the existing signature.
-- All publication now flows through the single authoritative mechanism (migration 161).
-- Admin bypass is routed as admin_exemption; normal credit publication as credits.

create or replace function consume_credit_and_publish(
  p_listing_id uuid,
  p_profile_id uuid,
  p_actor text,
  p_admin_bypass boolean default false,
  p_bypass_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
begin
  if p_admin_bypass then
    return authorise_publication(
      p_listing_id,
      p_profile_id,
      p_actor,
      'admin_exemption',
      null,
      null,
      p_bypass_reason
    );
  end if;

  return authorise_publication(
    p_listing_id,
    p_profile_id,
    p_actor,
    'credits',
    null,
    null,
    null
  );
end;
$$;

revoke execute on function consume_credit_and_publish(uuid, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function consume_credit_and_publish(uuid, uuid, text, boolean, text) to service_role;

comment on function consume_credit_and_publish(uuid, uuid, text, boolean, text) is
  'Thin wrapper delegating to authorise_publication. Admin bypass routes as admin_exemption; normal routes as credits. Preserved for backward compatibility with existing callers.';
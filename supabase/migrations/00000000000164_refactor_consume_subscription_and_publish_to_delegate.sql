-- Migration 164: Refactor consume_subscription_and_publish to delegate to authorise_publication
-- The legacy RPC becomes a thin wrapper preserving the existing signature.
-- Subscription consumption is routed as method='credits' with subscription_id captured.
-- Admin bypass is routed as admin_exemption.

create or replace function consume_subscription_and_publish(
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
declare
  v_sub_id uuid;
  v_sub_remaining integer;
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

  -- Resolve the active subscription to pass its id to authorise_publication
  select id, remaining_listings into v_sub_id, v_sub_remaining
  from subscription
  where profile_id = p_profile_id
    and status = 'active'
    and remaining_listings > 0
    and expires_at > now()
  order by created_at asc
  limit 1;

  if v_sub_id is null then
    raise exception 'No active subscription with remaining listings for profile: %', p_profile_id;
  end if;

  return authorise_publication(
    p_listing_id,
    p_profile_id,
    p_actor,
    'credits',
    null,
    v_sub_id,
    null
  );
end;
$$;

revoke execute on function consume_subscription_and_publish(uuid, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function consume_subscription_and_publish(uuid, uuid, text, boolean, text) to service_role;

comment on function consume_subscription_and_publish(uuid, uuid, text, boolean, text) is
  'Thin wrapper delegating to authorise_publication with method=credits and subscription_id. Admin bypass routes as admin_exemption. Preserved for backward compatibility.';
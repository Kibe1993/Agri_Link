-- Migration 153: Fix consume_credit_and_publish RPC ownership check
-- Bug: The RPC referenced v_listing.profile_id, but the listing table
-- uses seller_profile_id. This caused a runtime error
-- ("record v_listing has no field profile_id") for all non-admin
-- credit-based publication attempts.
-- Fix: Recreate the function with the correct column name (seller_profile_id).
-- Preserves: security definer, search_path, revoke/grant, admin bypass,
--   atomic credit deduction + publication, audit record, history insert.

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
declare
  v_listing record;
  v_credit_id uuid;
  v_current_remaining integer;
  v_credit_cost integer;
  v_pricing_snapshot jsonb;
  v_previous_status listing_status_enum;
begin
  select * into v_listing
  from listing
  where id = p_listing_id
  for update;

  if not found then
    raise exception 'Listing not found: %', p_listing_id;
  end if;

  if v_listing.status not in ('draft', 'awaiting_payment') then
    raise exception 'Cannot publish listing in status: %', v_listing.status;
  end if;

  if not p_admin_bypass and v_listing.seller_profile_id != p_profile_id then
    raise exception 'Not authorized to publish this listing';
  end if;

  if p_admin_bypass and p_bypass_reason is null then
    raise exception 'Bypass reason required for admin bypass';
  end if;

  v_previous_status := v_listing.status;

  select value into v_credit_cost
  from pricing_config
  where key = 'publication_credit_cost_default'
  limit 1;
  if v_credit_cost is null then
    v_credit_cost := 1;
  end if;

  v_pricing_snapshot := jsonb_build_object(
    'bracket_id', v_listing.commercial_bracket_id,
    'credit_cost', v_credit_cost,
    'captured_at', now()
  );

  if p_admin_bypass then
    insert into admin_bypass_audit (admin_profile_id, listing_id, bypass_type, reason)
    values (p_profile_id, p_listing_id, 'credit_and_publication_bypass', p_bypass_reason);
  else
    select id, credits_remaining into v_credit_id, v_current_remaining
    from listing_credit
    where profile_id = p_profile_id
      and credits_remaining > 0
    order by created_at asc
    for update skip locked
    limit 1;

    if v_credit_id is null then
      raise exception 'No credits available for profile: %', p_profile_id;
    end if;

    if v_current_remaining < v_credit_cost then
      raise exception 'Insufficient credits: have %, need %', v_current_remaining, v_credit_cost;
    end if;

    update listing_credit
    set credits_remaining = v_current_remaining - v_credit_cost
    where id = v_credit_id;

    insert into credit_transaction (credit_id, listing_id, transaction_type, amount)
    values (v_credit_id, p_listing_id, 'consumption', -v_credit_cost);
  end if;

  update listing
  set status = 'active',
      published_at = now(),
      payment_state = 'paid',
      entitlement_state = case when p_admin_bypass then 'not_applicable' else 'consumed' end,
      publication_state = 'published',
      pricing_snapshot = v_pricing_snapshot
  where id = p_listing_id;

  insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
  values (
    p_listing_id,
    v_previous_status,
    'active',
    p_actor,
    case when p_admin_bypass then 'Admin bypass — ' || p_bypass_reason else 'Credit consumed for listing publication' end
  );

  return p_listing_id;
end;
$$;

revoke execute on function consume_credit_and_publish(uuid, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function consume_credit_and_publish(uuid, uuid, text, boolean, text) to service_role;

comment on function consume_credit_and_publish(uuid, uuid, text, boolean, text) is
  'Atomic credit deduction + listing publication. Single transaction. Automatic publication (active, not pending_review). Admin bypass audited. Service-role only. Fixed: uses seller_profile_id (not profile_id).';
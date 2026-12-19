-- Migration 156: Create consume_subscription_and_publish RPC
-- Problem: checkAndConsumeSubscription() + separate transitionStatus() can
--   leak allowance if the second call fails. No atomic RPC exists.
-- Fix: Create consume_subscription_and_publish RPC mirroring
--   consume_credit_and_publish. Atomically decrements subscription
--   remaining_listings and publishes the listing in a single transaction.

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
  v_listing record;
  v_sub_id uuid;
  v_sub_remaining integer;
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

  if p_admin_bypass then
    insert into admin_bypass_audit (admin_profile_id, listing_id, bypass_type, reason)
    values (p_profile_id, p_listing_id, 'subscription_and_publication_bypass', p_bypass_reason);
  else
    -- Find an active subscription with remaining listings
    select id, remaining_listings into v_sub_id, v_sub_remaining
    from subscription
    where profile_id = p_profile_id
      and status = 'active'
      and remaining_listings > 0
      and expires_at > now()
    order by created_at asc
    for update skip locked
    limit 1;

    if v_sub_id is null then
      raise exception 'No active subscription with remaining listings for profile: %', p_profile_id;
    end if;

    -- Decrement remaining listings
    update subscription
    set remaining_listings = v_sub_remaining - 1
    where id = v_sub_id;
  end if;

  -- Publish the listing
  update listing
  set status = 'active',
      published_at = now(),
      payment_state = 'paid',
      entitlement_state = case when p_admin_bypass then 'not_applicable' else 'subscription' end,
      publication_state = 'published'
  where id = p_listing_id;

  insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
  values (
    p_listing_id,
    v_previous_status,
    'active',
    p_actor,
    case when p_admin_bypass then 'Admin bypass — ' || p_bypass_reason else 'Subscription allowance consumed for listing publication' end
  );

  return p_listing_id;
end;
$$;

revoke execute on function consume_subscription_and_publish(uuid, uuid, text, boolean, text) from public, anon, authenticated;
grant execute on function consume_subscription_and_publish(uuid, uuid, text, boolean, text) to service_role;

comment on function consume_subscription_and_publish(uuid, uuid, text, boolean, text) is
  'Atomic subscription allowance deduction + listing publication. Single transaction. Automatic publication (active, not pending_review). Admin bypass audited. Service-role only.';
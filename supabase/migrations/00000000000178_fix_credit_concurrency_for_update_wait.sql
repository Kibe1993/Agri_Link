-- Migration 178: Fix credit double-spend firewall — FOR UPDATE instead of SKIP LOCKED
-- Bug: authorise_publication and consume_credit_atomic used FOR UPDATE SKIP LOCKED
-- on listing_credit and subscription rows. SKIP LOCKED prevents double-spend but
-- causes false negatives: if two concurrent requests for DIFFERENT listings hit
-- the same credit row, the second skips the locked row and fails with
-- "No credits available" even though there are enough credits remaining.
--
-- Fix: Use plain FOR UPDATE (wait) instead of FOR UPDATE SKIP LOCKED.
-- This serializes concurrent requests on the same credit/subscription row:
--   Request A: locks row, decrements 3→2, commits
--   Request B: waits for lock, re-reads row, sees 2, decrements 2→1, commits
-- Both succeed. No double-spend. No false negatives.
--
-- The listing-level FOR UPDATE + authorisation_method IS NOT NULL check
-- already prevents double-publication of the SAME listing. This migration
-- fixes the cross-listing concurrency case.

-- 1. Recreate consume_credit_atomic with FOR UPDATE (no SKIP LOCKED)
create or replace function consume_credit_atomic(p_profile_id uuid, p_listing_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_credit_id uuid;
  v_current_remaining integer;
begin
  -- Lock and decrement a credit atomically.
  -- FOR UPDATE (wait) ensures concurrent requests serialize on the same row:
  -- the second request waits for the first to commit, then sees the updated balance.
  select id, credits_remaining into v_credit_id, v_current_remaining
  from listing_credit
  where profile_id = p_profile_id
    and credits_remaining > 0
  order by created_at asc
  for update
  limit 1;

  if v_credit_id is null then
    raise exception 'No credits available for profile: %', p_profile_id;
  end if;

  update listing_credit
  set credits_remaining = v_current_remaining - 1
  where id = v_credit_id;

  insert into credit_transaction (credit_id, listing_id, transaction_type, amount)
  values (v_credit_id, p_listing_id, 'consumption', -1);

  return v_credit_id;
end;
$$;

revoke execute on function consume_credit_atomic(uuid, uuid) from public, anon, authenticated;
grant execute on function consume_credit_atomic(uuid, uuid) to service_role;

comment on function consume_credit_atomic(uuid, uuid) is
  'Atomic credit consumption. FOR UPDATE (wait) serializes concurrent requests on the same credit row — second request waits for first to commit, then sees updated balance. Prevents double-spend without false negatives. Service-role only.';

-- 2. Recreate authorise_publication with FOR UPDATE (no SKIP LOCKED) for credits and subscription
create or replace function authorise_publication(
  p_listing_id uuid,
  p_profile_id uuid,
  p_actor text,
  p_method text,
  p_payment_id uuid default null,
  p_subscription_id uuid default null,
  p_bypass_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_listing record;
  v_previous_status listing_status_enum;
  v_credit_id uuid;
  v_current_remaining integer;
  v_credit_cost integer;
  v_token_rate numeric;
  v_currency text := 'KES';
  v_pricing_snapshot jsonb;
  v_sub_id uuid;
  v_sub_remaining integer;
  v_payment record;
  v_duration_days numeric;
  v_expires_at timestamptz;
begin
  select * into v_listing
  from listing
  where id = p_listing_id
  for update;

  if not found then
    raise exception 'Listing not found';
  end if;

  if v_listing.deleted_at is not null then
    raise exception 'Listing not found';
  end if;

  if p_method = 'admin_exemption' then
    if v_listing.status not in ('draft', 'awaiting_payment', 'pending_review', 'payment_processing') then
      raise exception 'Cannot publish listing in status: %', v_listing.status;
    end if;
  else
    if v_listing.status not in ('draft', 'awaiting_payment') then
      raise exception 'Cannot publish listing in status: %', v_listing.status;
    end if;
  end if;

  if v_listing.authorisation_method is not null then
    raise exception 'Publication already satisfied';
  end if;

  if p_method <> 'admin_exemption' and v_listing.seller_profile_id <> p_profile_id then
    raise exception 'Not authorized to publish this listing';
  end if;

  v_previous_status := v_listing.status;

  if v_listing.commercial_bracket_id is not null then
    if v_listing.posting_activity is not null then
      select token_rate, credit_cost into v_token_rate, v_credit_cost
      from bracket_token_rate
      where bracket_id = v_listing.commercial_bracket_id
        and activity = v_listing.posting_activity
        and is_active = true
      limit 1;
    else
      select token_rate, credit_cost into v_token_rate, v_credit_cost
      from bracket_token_rate
      where bracket_id = v_listing.commercial_bracket_id
        and is_active = true
      limit 1;
    end if;
  end if;

  if v_credit_cost is null then
    select value into v_credit_cost
    from pricing_config
    where key = 'publication_credit_cost_default'
    limit 1;
    if v_credit_cost is null then
      v_credit_cost := 1;
    end if;
  end if;

  if v_token_rate is null then
    select value into v_token_rate
    from pricing_config
    where key = 'listing_fee_standard'
    limit 1;
    if v_token_rate is null then
      v_token_rate := 100;
    end if;
  end if;

  case p_method
    when 'credits' then
      if p_subscription_id is not null then
        -- FOR UPDATE (wait): concurrent requests serialize on the same subscription row
        select id, remaining_listings into v_sub_id, v_sub_remaining
        from subscription
        where id = p_subscription_id
          and profile_id = p_profile_id
          and status = 'active'
          and remaining_listings > 0
          and expires_at > now()
        for update;

        if v_sub_id is null then
          raise exception 'No active subscription with remaining listings';
        end if;

        update subscription
        set remaining_listings = v_sub_remaining - 1
        where id = v_sub_id;

        v_pricing_snapshot := jsonb_build_object(
          'bracket_id', v_listing.commercial_bracket_id,
          'token_rate', v_token_rate,
          'credit_cost', 1,
          'currency', v_currency,
          'captured_at', now(),
          'method', 'credits',
          'subscription_id', p_subscription_id
        );
      else
        -- FOR UPDATE (wait): concurrent requests serialize on the same credit row.
        -- The second request waits for the first to commit, then sees the updated
        -- credits_remaining. This prevents false negatives (failing when there are
        -- actually enough credits) while still preventing double-spend.
        select id, credits_remaining into v_credit_id, v_current_remaining
        from listing_credit
        where profile_id = p_profile_id
          and credits_remaining > 0
        order by created_at asc
        for update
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

        v_pricing_snapshot := jsonb_build_object(
          'bracket_id', v_listing.commercial_bracket_id,
          'token_rate', v_token_rate,
          'credit_cost', v_credit_cost,
          'currency', v_currency,
          'captured_at', now(),
          'method', 'credits',
          'credit_id', v_credit_id
        );
      end if;

    when 'direct_payment' then
      if p_payment_id is null then
        raise exception 'Payment not verified';
      end if;

      select * into v_payment
      from payment
      where id = p_payment_id
      for update;

      if not found then
        raise exception 'Payment not verified';
      end if;

      if v_payment.status <> 'successful' then
        raise exception 'Payment not verified';
      end if;

      if v_payment.listing_id <> p_listing_id then
        raise exception 'Payment not verified';
      end if;

      v_pricing_snapshot := jsonb_build_object(
        'bracket_id', v_listing.commercial_bracket_id,
        'token_rate', v_payment.amount,
        'credit_cost', 0,
        'currency', v_currency,
        'captured_at', now(),
        'method', 'direct_payment',
        'payment_id', p_payment_id
      );

    when 'free_entitlement' then
      if v_listing.commercial_classification = true and coalesce(v_token_rate, 0) > 0 then
        raise exception 'No valid free entitlement';
      end if;

      v_pricing_snapshot := jsonb_build_object(
        'bracket_id', v_listing.commercial_bracket_id,
        'token_rate', 0,
        'credit_cost', 0,
        'currency', v_currency,
        'captured_at', now(),
        'method', 'free_entitlement'
      );

    when 'admin_exemption' then
      if p_bypass_reason is null then
        raise exception 'Bypass reason required';
      end if;

      insert into admin_bypass_audit (admin_profile_id, listing_id, bypass_type, reason)
      values (p_profile_id, p_listing_id, 'publication_exemption', p_bypass_reason);

      v_pricing_snapshot := jsonb_build_object(
        'bracket_id', v_listing.commercial_bracket_id,
        'token_rate', v_token_rate,
        'credit_cost', v_credit_cost,
        'currency', v_currency,
        'captured_at', now(),
        'method', 'admin_exemption',
        'bypass_reason', p_bypass_reason
      );

    else
      raise exception 'Invalid authorisation method: %', p_method;
  end case;

  select value into v_duration_days
  from pricing_config
  where key = 'listing_duration_days'
  limit 1;
  if v_duration_days is null then
    v_duration_days := 30;
  end if;
  v_expires_at := now() + (v_duration_days || ' days')::interval;

  update listing
  set status = 'active',
      published_at = now(),
      expires_at = v_expires_at,
      moderation_status = 'approved',
      payment_state = (case when p_method in ('direct_payment', 'credits') then 'paid' else 'unpaid' end)::payment_state_enum,
      entitlement_state = (case when p_method = 'credits' then 'consumed' else 'not_applicable' end)::entitlement_state_enum,
      publication_state = 'published',
      authorisation_method = p_method::authorisation_method_enum,
      pricing_snapshot = v_pricing_snapshot
  where id = p_listing_id;

  insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
  values (
    p_listing_id,
    v_previous_status,
    'active',
    p_actor,
    case p_method
      when 'credits' then 'Credit consumed for listing publication'
      when 'direct_payment' then 'Direct payment verified — automatic publication'
      when 'free_entitlement' then 'Free entitlement (community or zero-fee listing) — automatic publication'
      when 'admin_exemption' then 'Admin exemption — ' || p_bypass_reason
      else 'Listing published'
    end
  );

  insert into saved_search_match_queue (listing_id)
  values (p_listing_id)
  on conflict (listing_id) do nothing;

  return p_listing_id;
end;
$$;

revoke execute on function authorise_publication(uuid, uuid, text, text, uuid, uuid, text) from public, anon, authenticated;
grant execute on function authorise_publication(uuid, uuid, text, text, uuid, uuid, text) to service_role;

comment on function authorise_publication(uuid, uuid, text, text, uuid, uuid, text) is
  'Single authoritative publication-authorisation mechanism. Four legitimate sources: credits, direct_payment, free_entitlement, admin_exemption. Credit and subscription rows locked with FOR UPDATE (wait) — concurrent requests serialize on the same row, preventing double-spend without false negatives. Listing row locked with FOR UPDATE + authorisation_method IS NOT NULL check prevents double-publication of the same listing. Service-role only.';
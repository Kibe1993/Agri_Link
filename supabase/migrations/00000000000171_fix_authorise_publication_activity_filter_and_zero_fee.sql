-- Migration 171: Fix authorise_publication RPC
-- Two fixes:
-- 1. Filter bracket_token_rate by posting_activity when available, so brackets
--    with multiple activities at different rates (e.g. supplier_dealer: 40 vs 150 KES)
--    charge the correct activity-specific rate.
-- 2. Allow free_entitlement for commercial listings with token_rate = 0 (zero-fee
--    brackets). Previously the branch rejected any listing where commercial_classification
--    was not false, blocking publication of commercial listings with zero-fee brackets.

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
  v_credit_row record;
  v_needed integer;
  v_apply integer;
  v_total_remaining integer;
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

  if v_listing.status not in ('draft', 'awaiting_payment') then
    raise exception 'Cannot publish listing in status: %', v_listing.status;
  end if;

  if v_listing.authorisation_method is not null then
    raise exception 'Publication already satisfied';
  end if;

  if p_method <> 'admin_exemption' and v_listing.seller_profile_id <> p_profile_id then
    raise exception 'Not authorized to publish this listing';
  end if;

  v_previous_status := v_listing.status;

  -- Resolve pricing from bracket_token_rate (primary) with pricing_config fallback
  -- FIX 1: filter by posting_activity when available so brackets with multiple
  -- activities at different rates charge the correct activity-specific rate.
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
        select id, remaining_listings into v_sub_id, v_sub_remaining
        from subscription
        where id = p_subscription_id
          and profile_id = p_profile_id
          and status = 'active'
          and remaining_listings > 0
          and expires_at > now()
        for update skip locked;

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
        select coalesce(sum(credits_remaining), 0) into v_total_remaining
        from listing_credit
        where profile_id = p_profile_id
          and credits_remaining > 0;

        if v_total_remaining < v_credit_cost then
          raise exception 'Insufficient credits: have %, need %', v_total_remaining, v_credit_cost;
        end if;

        v_needed := v_credit_cost;
        v_credit_id := null;

        for v_credit_row in
          select id, credits_remaining
          from listing_credit
          where profile_id = p_profile_id
            and credits_remaining > 0
          order by created_at asc
          for update
        loop
          exit when v_needed <= 0;

          v_apply := least(v_credit_row.credits_remaining, v_needed);
          update listing_credit
          set credits_remaining = credits_remaining - v_apply
          where id = v_credit_row.id;

          insert into credit_transaction (credit_id, listing_id, transaction_type, amount)
          values (v_credit_row.id, p_listing_id, 'consumption', -v_apply);

          if v_credit_id is null then
            v_credit_id := v_credit_row.id;
          end if;
          v_needed := v_needed - v_apply;
        end loop;

        if v_needed <> 0 then
          raise exception 'Insufficient credits';
        end if;

        /*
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
        */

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

      if v_payment.amount < v_token_rate then
        raise exception 'Payment amount does not match listing fee';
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
      -- FIX 2: allow zero-fee commercial listings (token_rate = 0) in addition
      -- to community listings (commercial_classification = false).
      -- Only reject commercial listings that have a positive token_rate.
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
      payment_state = case when p_method = 'direct_payment' then 'paid' when p_method = 'credits' then 'paid' else 'not_applicable' end,
      entitlement_state = case
        when p_method = 'credits' and p_subscription_id is not null then 'subscription'
        when p_method = 'credits' then 'consumed'
        when p_method = 'free_entitlement' then 'not_applicable'
        when p_method = 'admin_exemption' then 'not_applicable'
        else 'paid'
      end,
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
  'Single authoritative publication-authorisation mechanism. Four legitimate sources: credits, direct_payment, free_entitlement, admin_exemption. Atomic, idempotent, serialised via FOR UPDATE. Filters bracket_token_rate by posting_activity when available. Allows zero-fee commercial listings via free_entitlement. Service-role only.';
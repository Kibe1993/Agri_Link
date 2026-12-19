-- Migration 163: Refactor fulfil_payment for listing_fee to delegate to authorise_publication
-- The listing_fee branch now calls authorise_publication(method='direct_payment')
-- instead of directly setting status='active'. This routes payment-verified
-- publication through the single authoritative mechanism.
-- Other purposes (credit_bundle, featured_upgrade, renewal, business_subscription)
-- are unchanged. Idempotency and exception handler preserved.

create or replace function fulfil_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_payment record;
  v_current_status text;
  v_duration_days numeric;
  v_expires_at timestamptz;
  v_bundle_id text;
  v_credits integer;
  v_credit_id uuid;
  v_package text;
  v_included_listings integer;
  v_sub_expires_at timestamptz;
  v_org_id text;
  v_sub_duration_days numeric;
  v_credit_pkg record;
  v_seller_profile_id uuid;
begin
  select * into v_payment
  from payment
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Payment not found: %', p_payment_id;
  end if;

  if v_payment.fulfilment_status = 'fulfilled' then
    return;
  end if;

  if v_payment.fulfilment_status = 'failed' then
    raise exception 'Payment fulfilment already failed: %', p_payment_id;
  end if;

  if v_payment.status <> 'successful' then
    raise exception 'Payment not successful, cannot fulfil: %', p_payment_id;
  end if;

  select value into v_duration_days
  from pricing_config
  where key = 'listing_duration_days'
  limit 1;
  if v_duration_days is null then
    v_duration_days := 30;
  end if;
  v_expires_at := now() + (v_duration_days || ' days')::interval;

  case v_payment.payment_purpose
    when 'listing_fee' then
      select status, seller_profile_id into v_current_status, v_seller_profile_id
      from listing
      where id = v_payment.listing_id
      for update;

      if v_current_status is null then
        raise exception 'Listing not found for payment: %', p_payment_id;
      end if;

      -- State machine enforcement: reject transitions from sold/expired/rejected
      if v_current_status in ('sold', 'expired', 'rejected') then
        raise exception 'Cannot activate listing in status: %', v_current_status;
      end if;

      -- If listing is in an intermediate state (payment_processing/pending_review),
      -- transition back to awaiting_payment so authorise_publication can accept it
      if v_current_status in ('payment_processing', 'pending_review') then
        update listing
        set status = 'awaiting_payment'
        where id = v_payment.listing_id;

        insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
        values (v_payment.listing_id, v_current_status::listing_status_enum, 'awaiting_payment', 'system', 'Payment fulfilment — returning to awaiting_payment for authorisation');
      end if;

      -- Delegate to the single authoritative publication mechanism
      perform authorise_publication(
        v_payment.listing_id,
        v_seller_profile_id,
        'system',
        'direct_payment',
        p_payment_id,
        null,
        null
      );

    when 'credit_bundle' then
      v_bundle_id := (v_payment.metadata->>'credit_package_id');

      if v_bundle_id is not null then
        if v_payment.pricing_snapshot ? 'credit_package_snapshot' then
          v_credits := coalesce(
            (v_payment.pricing_snapshot->'credit_package_snapshot'->>'credits')::integer,
            0
          );
          if v_payment.amount < coalesce(
            (v_payment.pricing_snapshot->'credit_package_snapshot'->>'price')::numeric,
            0
          ) then
            raise exception 'Payment amount does not match credit package price';
          end if;
        else
          select credits, price into v_credit_pkg
          from credit_package
          where id = v_bundle_id::uuid
            and is_active = true
          limit 1;

          if not found then
            raise exception 'Credit package not found or inactive: %', v_bundle_id;
          end if;

          v_credits := v_credit_pkg.credits;
        end if;
      else
        v_bundle_id := (v_payment.metadata->>'bundle_id');
        select value into v_credits
        from pricing_config
        where key = 'credit_bundle_' || v_bundle_id || '_credits'
        limit 1;
        if v_credits is null then
          v_credits := coalesce((v_payment.metadata->>'credits')::integer, 0);
        end if;
      end if;

      if v_credits is null or v_credits <= 0 then
        raise exception 'Invalid credit bundle: %', v_bundle_id;
      end if;

      insert into listing_credit (profile_id, payment_id, credits_purchased, credits_remaining)
      values (v_payment.profile_id, v_payment.id, v_credits, v_credits)
      returning id into v_credit_id;

      insert into credit_transaction (credit_id, transaction_type, amount)
      values (v_credit_id, 'purchase', v_credits);

    when 'featured_upgrade' then
      update listing
      set is_featured = true
      where id = v_payment.listing_id;

    when 'renewal' then
      select status into v_current_status
      from listing
      where id = v_payment.listing_id
      for update;

      if v_current_status not in ('expired', 'active', 'paused') then
        raise exception 'Cannot renew listing in status: %', v_current_status;
      end if;

      update listing
      set expires_at = v_expires_at, status = 'active'
      where id = v_payment.listing_id;

      insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
      values (v_payment.listing_id, v_current_status::listing_status_enum, 'active', 'system', 'Renewal payment confirmed');

    when 'business_subscription' then
      v_package := v_payment.metadata->>'package';
      if v_package is null then
        raise exception 'Missing package in payment metadata for business_subscription';
      end if;

      select value into v_included_listings
      from pricing_config
      where key = 'package_' || v_package || '_listings'
      limit 1;
      if v_included_listings is null then
        v_included_listings := 0;
      end if;

      select value into v_sub_duration_days
      from pricing_config
      where key = 'subscription_duration_days'
      limit 1;
      if v_sub_duration_days is null then
        v_sub_duration_days := 30;
      end if;
      v_sub_expires_at := now() + (v_sub_duration_days || ' days')::interval;

      v_org_id := v_payment.metadata->>'organisation_id';

      if v_org_id is not null then
        insert into subscription (
          organisation_id, payment_id, payment_reference,
          package, included_listings, remaining_listings,
          status, starts_at, expires_at
        )
        values (
          v_org_id::uuid, v_payment.id, v_payment.idempotency_key,
          v_package::subscription_package_enum, v_included_listings, v_included_listings,
          'active', now(), v_sub_expires_at
        );
      else
        insert into subscription (
          profile_id, payment_id, payment_reference,
          package, included_listings, remaining_listings,
          status, starts_at, expires_at
        )
        values (
          v_payment.profile_id, v_payment.id, v_payment.idempotency_key,
          v_package::subscription_package_enum, v_included_listings, v_included_listings,
          'active', now(), v_sub_expires_at
        );
      end if;

    else
      raise exception 'Unknown payment purpose: %', v_payment.payment_purpose;
  end case;

  update payment
  set fulfilment_status = 'fulfilled',
      confirmed_at = now()
  where id = p_payment_id;

exception
  when others then
    update payment
    set fulfilment_status = 'failed'
    where id = p_payment_id;
    raise;
end;
$$;

comment on function fulfil_payment(uuid) is
  'Idempotent payment fulfilment. listing_fee branch delegates to authorise_publication (direct_payment). Other purposes unchanged. State machine enforced. Service-role only.';
-- Atomic fulfilment RPC: single transaction for payment fulfilment.
-- Fixes F5.6 (non-atomic), F5.7 (auto-KYC), F5.8 (published_at on pending_review).

create or replace function fulfil_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  v_payment record;
  v_current_status text;
  v_duration_days numeric;
  v_expires_at timestamptz;
  v_bundle_id text;
  v_credits integer;
  v_credit_id uuid;
begin
  -- Lock payment row for update
  select * into v_payment
  from payment
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Payment not found: %', p_payment_id;
  end if;

  -- Idempotent skip: already fulfilled
  if v_payment.fulfilment_status = 'fulfilled' then
    return;
  end if;

  -- Cannot fulfil a failed or non-successful payment
  if v_payment.fulfilment_status = 'failed' then
    raise exception 'Payment fulfilment already failed: %', p_payment_id;
  end if;

  if v_payment.status <> 'successful' then
    raise exception 'Payment not successful, cannot fulfil: %', p_payment_id;
  end if;

  -- Get listing duration from pricing config
  select value into v_duration_days
  from pricing_config
  where key = 'listing_duration_days'
  limit 1;
  if v_duration_days is null then
    v_duration_days := 30;
  end if;
  v_expires_at := now() + (v_duration_days || ' days')::interval;

  -- Switch on payment purpose
  case v_payment.payment_purpose
    when 'listing_fee' then
      -- Get current listing status
      select status into v_current_status
      from listing
      where id = v_payment.listing_id
      for update;

      if v_current_status is null then
        raise exception 'Listing not found for payment: %', p_payment_id;
      end if;

      -- Transition listing to pending_review (NOT active)
      -- published_at is set only when becoming active, NOT pending_review
      update listing
      set status = 'pending_review',
          expires_at = v_expires_at
      where id = v_payment.listing_id;

      -- Record status history atomically
      insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
      values (v_payment.listing_id, v_current_status::listing_status_enum, 'pending_review', 'system', 'Payment confirmed');

    when 'credit_bundle' then
      -- Get bundle credits from pricing snapshot or metadata
      v_bundle_id := (v_payment.metadata->>'bundle_id');
      select value into v_credits
      from pricing_config
      where key = 'credit_bundle_' || v_bundle_id || '_credits'
      limit 1;
      if v_credits is null then
        v_credits := coalesce((v_payment.metadata->>'credits')::integer, 0);
      end if;
      if v_credits <= 0 then
        raise exception 'Invalid credit bundle: %', v_bundle_id;
      end if;

      -- Insert credit and transaction atomically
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
      update listing
      set expires_at = v_expires_at, status = 'active'
      where id = v_payment.listing_id;

    when 'business_subscription' then
      -- Activate subscription WITHOUT setting verification_status = 'verified'
      -- KYC verification is a separate manual process
      -- (business_profile has no subscription columns; fulfilment marks payment complete)
      null;

    else
      raise exception 'Unknown payment purpose: %', v_payment.payment_purpose;
  end case;

  -- Mark fulfilment as complete
  update payment
  set fulfilment_status = 'fulfilled',
      confirmed_at = now()
  where id = p_payment_id;

exception
  when others then
    -- Mark fulfilment as failed, keep payment.status = 'successful'
    update payment
    set fulfilment_status = 'failed'
    where id = p_payment_id;
    raise;
end;
$$;
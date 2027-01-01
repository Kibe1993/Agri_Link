-- Migration 221: Create atomic refund_payment RPC
-- Fixes: D7 — refundPayment was non-atomic (7 separate Supabase calls),
-- didn't clear authorisation_method, and had no FOR UPDATE lock.
-- This RPC does everything in a single database transaction.

create or replace function refund_payment(
  p_payment_id uuid,
  p_actor_profile_id uuid,
  p_reason text
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_payment record;
  v_credit record;
  v_listing_id uuid;
  v_mpesa_reversal_attempted boolean := false;
begin
  -- Lock the payment row for the duration of the transaction.
  select * into v_payment
  from payment
  where id = p_payment_id
  for update;

  if v_payment.id is null then
    raise exception 'Payment not found: %', p_payment_id;
  end if;

  if v_payment.status != 'successful' then
    raise exception 'Cannot refund payment in status: %', v_payment.status;
  end if;

  if v_payment.fulfilment_status != 'fulfilled' then
    raise exception 'Payment not yet fulfilled';
  end if;

  -- Mark payment as reversed.
  update payment
    set status = 'reversed', fulfilment_status = 'failed'
    where id = p_payment_id;

  -- Handle credit bundle refunds.
  if v_payment.payment_purpose = 'credit_bundle' then
    select * into v_credit
    from listing_credit
    where payment_id = p_payment_id
    for update;

    if v_credit.id is not null then
      -- Zero out the remaining credits.
      update listing_credit
        set credits_remaining = 0
        where id = v_credit.id;

      -- Record the refund transaction.
      insert into credit_transaction (credit_id, transaction_type, amount)
      values (v_credit.id, 'refund', -v_credit.credits_remaining);
    end if;
  end if;

  -- Un-publish the listing if applicable.
  v_listing_id := v_payment.listing_id;
  if v_listing_id is null and v_payment.payment_purpose = 'credit_bundle' then
    v_listing_id := (v_payment.metadata->>'listing_id')::uuid;
  end if;

  if v_listing_id is not null then
    -- Move listing back to draft.
    update listing
      set status = 'draft',
          authorisation_method = null,
          published_at = null
      where id = v_listing_id;

    -- Record status history.
    insert into listing_status_history (listing_id, from_status, to_status, reason, actor)
    select
      v_listing_id,
      'active',
      'draft',
      'Payment refunded: ' || p_reason,
      'system'
    where exists (select 1 from listing where id = v_listing_id and status = 'draft');
  end if;

  return jsonb_build_object(
    'reversed', true,
    'payment_id', p_payment_id,
    'listing_id', v_listing_id,
    'mpesa_reversal_attempted', v_mpesa_reversal_attempted
  );
end;
$$;

grant execute on function refund_payment(uuid, uuid, text) to authenticated;

-- Note: The M-Pesa B2C reversal (requestReversal) must still be called
-- from the application layer BEFORE calling this RPC, because it's an
-- external HTTP call that can't be done in PostgreSQL.
-- The application flow becomes:
-- 1. Call Daraja requestReversal (HTTP)
-- 2. If successful, call refund_payment RPC (atomic DB update)
-- 3. If Daraja fails, do NOT call refund_payment (payment stays successful)

notify pgrst, 'reload schema';
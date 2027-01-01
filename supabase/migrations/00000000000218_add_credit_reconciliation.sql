-- Migration 218: Add credit reconciliation function
-- Fixes: D3 — balance and ledger can diverge. No reconciliation existed.
-- This RPC verifies that listing_credit.credits_remaining matches the sum of
-- credit_transaction amounts for that credit. Returns discrepancies.

create or replace function reconcile_credit_balance(
  p_credit_id uuid default null
) returns table (
  credit_id uuid,
  profile_id uuid,
  stored_remaining integer,
  computed_remaining integer,
  discrepancy integer,
  is_consistent boolean
)
language plpgsql
security definer
as $$
begin
  return query
  select
    lc.id as credit_id,
    lc.profile_id as profile_id,
    lc.credits_remaining as stored_remaining,
    lc.credits_purchased + coalesce(
      (select sum(ct.amount) from credit_transaction ct where ct.credit_id = lc.id),
      0
    ) as computed_remaining,
    lc.credits_remaining - (
      lc.credits_purchased + coalesce(
        (select sum(ct.amount) from credit_transaction ct where ct.credit_id = lc.id),
        0
      )
    ) as discrepancy,
    (
      lc.credits_remaining = lc.credits_purchased + coalesce(
        (select sum(ct.amount) from credit_transaction ct where ct.credit_id = lc.id),
        0
      )
    ) as is_consistent
  from listing_credit lc
  where (p_credit_id is null or lc.id = p_credit_id);
end;
$$;

grant execute on function reconcile_credit_balance(uuid) to authenticated;

-- Also add a function to fix discrepancies (admin only).
create or replace function fix_credit_balance(
  p_credit_id uuid,
  p_reason text
) returns void
language plpgsql
security definer
as $$
declare
  v_stored integer;
  v_computed integer;
  v_profile_id uuid;
begin
  -- Only admins can call this.
  if not is_admin() then
    raise exception 'Only admins can fix credit balances' using errcode = '42501';
  end if;

  select credits_remaining, credits_purchased, profile_id
  into v_stored, v_computed, v_profile_id
  from listing_credit
  where id = p_credit_id
  for update;

  if v_stored is null then
    raise exception 'Credit not found: %', p_credit_id;
  end if;

  v_computed := v_computed + coalesce(
    (select sum(amount) from credit_transaction where credit_id = p_credit_id),
    0
  );

  if v_stored != v_computed then
    update listing_credit
      set credits_remaining = v_computed
      where id = p_credit_id;

    insert into credit_transaction (credit_id, transaction_type, amount)
    values (p_credit_id, 'administrative_adjustment', v_computed - v_stored);
  end if;
end;
$$;

grant execute on function fix_credit_balance(uuid, text) to authenticated;

notify pgrst, 'reload schema';
-- Atomic credit consumption RPC: prevents double-spend under concurrency.
-- Fixes F5.13 (read-then-decrement race condition).

create or replace function consume_credit_atomic(p_profile_id uuid, p_listing_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_credit_id uuid;
  v_current_remaining integer;
begin
  -- Lock and decrement a credit atomically using SKIP LOCKED
  -- This avoids blocking on credits being consumed by concurrent requests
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

  -- Decrement
  update listing_credit
  set credits_remaining = v_current_remaining - 1
  where id = v_credit_id;

  -- Record transaction atomically
  insert into credit_transaction (credit_id, listing_id, transaction_type, amount)
  values (v_credit_id, p_listing_id, 'consumption', -1);

  return v_credit_id;
end;
$$;
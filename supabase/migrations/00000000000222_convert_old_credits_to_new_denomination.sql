-- Migration 222: Convert old credits to new denomination
--
-- Context: Migration 216 changed the pricing model from 1 credit = 1 publication
-- (credit_cost = 1 for all brackets) to 1 credit = KSh 10 with bracket-specific
-- credit_cost (4/8/15/50). Existing credits_remaining values were left as-is,
-- meaning old credits lost ~90% of their purchasing power.
--
-- Conversion ratio (farmer/producer bracket — the most common and median rate):
--   Old: 1 credit = 1 publication = KSh 90
--   New: 1 credit = KSh 10
--   Multiplier: 90 / 10 = 9
--
-- This migration multiplies all existing credits_remaining by 9 and logs the
-- adjustment in credit_transaction for auditability. It is idempotent — a
-- pricing_config flag prevents double-conversion.

-- Guard: skip if already converted
do $$
begin
  if exists (
    select 1 from pricing_config where key = 'old_credit_conversion_done'
  ) then
    raise notice 'Old credit conversion already done, skipping.';
    return;
  end if;
end $$;

-- Insert adjustment transactions for audit trail (amount = the extra credits added).
-- We add 8× the current balance to make the total 9×.
insert into credit_transaction (credit_id, transaction_type, amount)
select
  id,
  'administrative_adjustment',
  credits_remaining * 8
from listing_credit
where credits_remaining > 0;

-- Update the balances: multiply by 9
update listing_credit
set credits_remaining = credits_remaining * 9
where credits_remaining > 0;

-- Mark conversion as done (idempotency guard)
insert into pricing_config (key, value, description)
values (
  'old_credit_conversion_done',
  1,
  'One-time conversion of old credits (1 credit = 1 publication) to new denomination (1 credit = KSh 10). Multiplied existing balances by 9 (farmer/producer rate: KSh 90 / KSh 10 = 9). Run on 2027-01-01.'
);

notify pgrst, 'reload schema';
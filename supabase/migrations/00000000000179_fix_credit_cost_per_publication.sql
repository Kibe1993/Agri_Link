-- Migration 179: Fix credit_cost in bracket_token_rate — should be 1 per publication
-- Bug: credit_cost was set to the number of credits in the package (3 for farmer,
-- 5 for service/equipment) instead of the credits consumed per publication (1).
-- The authorise_publication RPC uses credit_cost to decrement credits_remaining:
--   update listing_credit set credits_remaining = v_current_remaining - v_credit_cost
-- So publishing 1 farmer listing consumed 3 credits (the entire package) instead of 1.
--
-- Fix: set credit_cost = 1 for all bracket_token_rate rows.
-- The number of credits in a package is stored in credit_package.credits, not here.

update bracket_token_rate
set credit_cost = 1
where credit_cost <> 1;

comment on column bracket_token_rate.credit_cost is
  'Credits consumed per single listing publication in this bracket/activity. Always 1. The number of credits in a package is stored in credit_package.credits, not here.';
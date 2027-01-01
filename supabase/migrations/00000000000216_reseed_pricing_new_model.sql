-- Migration 216: Reseed bracket_token_rate with new approved pricing
-- New model: 1 credit = KSh 10
--   Produce & livestock:     KSh 40  = 4 credits
--   Products & equipment:    KSh 80  = 8 credits
--   Services:                KSh 150 = 15 credits
--   Institutions:            KSh 500 = 50 credits
-- This replaces the old rates (90/40/150/150 KES, credit_cost=1) from migrations 169+179.

-- Update existing rows with new prices and credit costs.
update bracket_token_rate
  set token_rate = 40.00, credit_cost = 4
  where bracket_id = (select id from commercial_pricing_bracket where name = 'farmer_producer')
    and activity = 'sell_produce';

update bracket_token_rate
  set token_rate = 40.00, credit_cost = 4
  where bracket_id = (select id from commercial_pricing_bracket where name = 'farmer_producer')
    and activity = 'sell_livestock';

update bracket_token_rate
  set token_rate = 80.00, credit_cost = 8
  where bracket_id = (select id from commercial_pricing_bracket where name = 'supplier_dealer')
    and activity = 'advertise_inputs';

update bracket_token_rate
  set token_rate = 80.00, credit_cost = 8
  where bracket_id = (select id from commercial_pricing_bracket where name = 'supplier_dealer')
    and activity = 'advertise_equipment';

update bracket_token_rate
  set token_rate = 150.00, credit_cost = 15
  where bracket_id = (select id from commercial_pricing_bracket where name = 'service_provider')
    and activity = 'offer_service';

-- Add rate for institution_financial / publish_institutional_offering (was missing).
insert into bracket_token_rate (bracket_id, activity, token_rate, currency, is_active, credit_cost)
  select id, 'publish_institutional_offering', 500.00, 'KES', true, 50
  from commercial_pricing_bracket
  where name = 'institution_financial'
  on conflict (bracket_id, activity) do update
    set token_rate = 500.00, credit_cost = 50, is_active = true;

-- Update pricing_config defaults to match.
update pricing_config
  set value = '40.00'
  where key = 'credit_reference_price';

update pricing_config
  set value = '4'
  where key = 'publication_credit_cost_default';

-- Update the comment on credit_cost column.
comment on column bracket_token_rate.credit_cost is
  'Credits consumed per single listing publication in this bracket/activity. With 1 credit = KSh 10: produce=4, equipment=8, services=15, institutions=50.';

notify pgrst, 'reload schema';
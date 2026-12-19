-- Migration 169: Seed bracket_token_rate with correct pricing
-- The table was empty, causing all brackets to default to token_rate=0 (free).
-- This seeds the correct rates per bracket × activity:
--   Farmer/Producer (sell_produce, sell_livestock): 90 KES, 3 credits
--   Supplier/Dealer (advertise_inputs): 40 KES, 1 credit
--   Supplier/Dealer (advertise_equipment): 150 KES, 5 credits
--   Service Provider (offer_service): 150 KES, 5 credits
-- Additive: inserts only, does not modify existing rows (table was empty).

insert into bracket_token_rate (bracket_id, activity, token_rate, currency, credit_cost, is_active)
select id, 'sell_produce', 90.00, 'KES', 3, true
from commercial_pricing_bracket where name = 'farmer_producer'
on conflict (bracket_id, activity) do nothing;

insert into bracket_token_rate (bracket_id, activity, token_rate, currency, credit_cost, is_active)
select id, 'sell_livestock', 90.00, 'KES', 3, true
from commercial_pricing_bracket where name = 'farmer_producer'
on conflict (bracket_id, activity) do nothing;

insert into bracket_token_rate (bracket_id, activity, token_rate, currency, credit_cost, is_active)
select id, 'advertise_inputs', 40.00, 'KES', 1, true
from commercial_pricing_bracket where name = 'supplier_dealer'
on conflict (bracket_id, activity) do nothing;

insert into bracket_token_rate (bracket_id, activity, token_rate, currency, credit_cost, is_active)
select id, 'advertise_equipment', 150.00, 'KES', 5, true
from commercial_pricing_bracket where name = 'supplier_dealer'
on conflict (bracket_id, activity) do nothing;

insert into bracket_token_rate (bracket_id, activity, token_rate, currency, credit_cost, is_active)
select id, 'offer_service', 150.00, 'KES', 5, true
from commercial_pricing_bracket where name = 'service_provider'
on conflict (bracket_id, activity) do nothing;
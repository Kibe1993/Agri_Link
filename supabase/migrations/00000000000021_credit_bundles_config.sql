-- Move credit bundle definitions to pricing_config (credits per bundle).

insert into pricing_config (key, value, description) values
  ('credit_bundle_5_credits', 5.00, 'Credits in 5-credit bundle'),
  ('credit_bundle_10_credits', 10.00, 'Credits in 10-credit bundle'),
  ('credit_bundle_20_credits', 20.00, 'Credits in 20-credit bundle')
on conflict (key) do nothing;
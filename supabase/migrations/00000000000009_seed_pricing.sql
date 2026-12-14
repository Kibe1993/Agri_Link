-- Seed default pricing configuration.

insert into pricing_config (key, value, description) values
  ('listing_fee_standard', 100.00, 'Standard listing publication fee (KES)'),
  ('featured_upgrade', 200.00, 'Featured listing upgrade fee (KES)'),
  ('listing_duration_days', 30.00, 'Default listing duration in days'),
  ('listing_renewal_fee', 100.00, 'Listing renewal fee (KES)'),
  ('credit_bundle_5', 400.00, '5-credit bundle (KES)'),
  ('credit_bundle_10', 700.00, '10-credit bundle (KES)'),
  ('credit_bundle_20', 1200.00, '20-credit bundle (KES)'),
  ('package_starter', 500.00, 'Starter business package monthly (KES)'),
  ('package_growth', 1500.00, 'Growth business package monthly (KES)'),
  ('package_premium', 3000.00, 'Premium business package monthly (KES)'),
  ('package_starter_listings', 10.00, 'Starter package included listings'),
  ('package_growth_listings', 30.00, 'Growth package included listings'),
  ('package_premium_listings', 100.00, 'Premium package included listings'),
  ('max_images_per_listing', 10.00, 'Maximum images per listing')
on conflict (key) do nothing;
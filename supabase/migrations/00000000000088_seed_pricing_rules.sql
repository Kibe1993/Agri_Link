-- Seed default pricing rules with specificity/priority.
-- Dependencies: migration 87 (pricing_rule table).
-- Correction 8: deterministic resolution.
-- Rollback: DELETE FROM pricing_rule WHERE rule_key IN (...).

insert into pricing_rule (rule_key, offering_family, capability, action_type, price, specificity, priority, description)
values
  ('listing_fee.physical.default', 'physical_product', null, 'listing_fee', 100.00, 2, 0, 'Default listing fee for physical products'),
  ('listing_fee.physical.supplier', 'physical_product', 'supplier', 'listing_fee', 50.00, 3, 10, 'Supplier discount on listing fee'),
  ('listing_fee.service.default', 'professional_service', 'service_provider', 'listing_fee', 150.00, 3, 0, 'Listing fee for professional services'),
  ('listing_fee.institutional.default', 'institutional_offer', 'institution_representative', 'advertising_fee', 500.00, 3, 0, 'Advertising fee for institutional offerings'),
  ('featured_upgrade.default', null, null, 'featured_upgrade', 200.00, 1, 0, 'Featured listing upgrade'),
  ('subscription.starter', null, 'business_seller', 'subscription', 500.00, 3, 0, 'Starter business subscription'),
  ('subscription.growth', null, 'business_seller', 'subscription', 1500.00, 3, 0, 'Growth business subscription'),
  ('subscription.premium', null, 'business_seller', 'subscription', 3000.00, 3, 0, 'Premium business subscription')
on conflict (rule_key) do nothing;

update pricing_rule set subscription_package = 'starter' where rule_key = 'subscription.starter';
update pricing_rule set subscription_package = 'growth' where rule_key = 'subscription.growth';
update pricing_rule set subscription_package = 'premium' where rule_key = 'subscription.premium';
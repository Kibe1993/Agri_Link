-- Migration 200: Expand category_bracket_mapping + seed institutional rates
--
-- Fixes three defects in the pricing bracket system:
--
-- 1. Many service subcategories added in migration 83 (agronomy-crop-services,
--    farm-management, technical-services, agricultural-training,
--    agricultural-consultancy, professional-services) were NOT mapped in
--    migration 117, causing classifyListing to return bracket=null and
--    publish to fail with "Cannot determine pricing bracket".
--
-- 2. Institutional product subcategories (loans, insurance-products,
--    savings-products, cooperative-programmes, grants-initiatives,
--    institutional-products) had no mapping at all.
--
-- 3. The institution_financial bracket had no seeded rate in bracket_token_rate,
--    and the publish_institutional_offering activity had no seeded rate.
--    This meant even if a mapping existed, resolve_credit_rules would return
--    nothing for institutional users.

-- =============================================================================
-- 1. Seed bracket_token_rate for institution_financial / publish_institutional_offering
-- =============================================================================

insert into bracket_token_rate (bracket_id, activity, token_rate, currency, credit_cost, is_active)
select id, 'publish_institutional_offering', 200.00, 'KES', 7, true
from commercial_pricing_bracket where name = 'institution_financial'
on conflict (bracket_id, activity) do nothing;

-- =============================================================================
-- 2. Expand category_bracket_mapping for service subcategories
--    Maps all professional service categories to service_provider / offer_service
-- =============================================================================

do $$
declare
  v_service uuid;
begin
  select id into v_service from commercial_pricing_bracket where name = 'service_provider';

  -- Professional services top-level + subcategories from migration 83
  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_service, 'offer_service'::posting_activity_enum
  from category c
  where c.slug in (
    'professional-services',
    'agronomy-crop-services',
    'farm-management',
    'technical-services',
    'agricultural-training',
    'agricultural-consultancy'
  )
  on conflict (category_id, activity) do nothing;
end $$;

-- =============================================================================
-- 3. Expand category_bracket_mapping for institutional product subcategories
--    Maps all institutional product categories to institution_financial /
--    publish_institutional_offering
-- =============================================================================

do $$
declare
  v_institution uuid;
begin
  select id into v_institution from commercial_pricing_bracket where name = 'institution_financial';

  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_institution, 'publish_institutional_offering'::posting_activity_enum
  from category c
  where c.slug in (
    'institutional-products',
    'loans',
    'insurance-products',
    'savings-products',
    'cooperative-programmes',
    'grants-initiatives'
  )
  on conflict (category_id, activity) do nothing;
end $$;
-- Migration 83: Seed expanded categories (professional services + institutional products)
-- Dependencies: migration 78 (applicable_offering_family column)
-- Sets applicable_offering_family correctly for each new category.

-- =============================================================================
-- Professional Services top-level category
-- =============================================================================

insert into category (name, slug, description, sort_order, applicable_offering_family)
values (
  'Professional Services', 'professional-services',
  'Veterinary, agronomy, farm management, technical services, training, consultancy',
  100, 'professional_service'
)
on conflict (slug) do nothing;

-- Update existing 'agricultural-services' to professional_service family
update category set applicable_offering_family = 'professional_service'
where slug = 'agricultural-services';

-- Subcategories for Professional Services
insert into category (name, slug, parent_id, sort_order, applicable_offering_family)
select sub.name, sub.slug, c.id, sub.sort_order, 'professional_service'
from category c
cross join (values
  ('Veterinary Services', 'veterinary-services', 1),
  ('Agronomy & Crop Services', 'agronomy-crop-services', 2),
  ('Farm Management', 'farm-management', 3),
  ('Technical Services', 'technical-services', 4),
  ('Agricultural Training', 'agricultural-training', 5),
  ('Agricultural Consultancy', 'agricultural-consultancy', 6)
) as sub(name, slug, sort_order)
where c.slug = 'professional-services'
on conflict (slug) do nothing;

-- =============================================================================
-- Institutional Products top-level category
-- =============================================================================

insert into category (name, slug, description, sort_order, applicable_offering_family)
values (
  'Institutional Products', 'institutional-products',
  'Loans, insurance, savings, cooperatives, grants and initiatives',
  110, 'institutional_offer'
)
on conflict (slug) do nothing;

-- Subcategories for Institutional Products
insert into category (name, slug, parent_id, sort_order, applicable_offering_family)
select sub.name, sub.slug, c.id, sub.sort_order, 'institutional_offer'
from category c
cross join (values
  ('Loans', 'loans', 1),
  ('Insurance Products', 'insurance-products', 2),
  ('Savings Products', 'savings-products', 3),
  ('Cooperative Programmes', 'cooperative-programmes', 4),
  ('Grants & Initiatives', 'grants-initiatives', 5)
) as sub(name, slug, sort_order)
where c.slug = 'institutional-products'
on conflict (slug) do nothing;

-- =============================================================================
-- Category attributes for professional service categories
-- =============================================================================

insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.name, attr.key, attr.dtype::attribute_data_type_enum, attr.required, attr.filterable, attr.opts, attr.sort_order
from category c
cross join (values
  ('Service Type', 'service_type', 'select', true, true, '["consultation","treatment","diagnosis","routine_check","emergency"]'::jsonb, 1),
  ('Animal Type', 'animal_type', 'select', false, true, '["cattle","goats","sheep","pigs","poultry","all"]'::jsonb, 2),
  ('Home Visit Available', 'home_visit_available', 'boolean', false, true, null::jsonb, 3)
) as attr(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'veterinary-services'
on conflict (category_id, attribute_key) do nothing;

insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.name, attr.key, attr.dtype::attribute_data_type_enum, attr.required, attr.filterable, attr.opts, attr.sort_order
from category c
cross join (values
  ('Crop Type', 'crop_type', 'select', true, true, '["maize","beans","potatoes","tomatoes","avocados","general"]'::jsonb, 1),
  ('Service Type', 'service_type', 'select', false, true, '["soil_testing","pest_management","fertiliser_advice","crop_monitoring"]'::jsonb, 2)
) as attr(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'agronomy-crop-services'
on conflict (category_id, attribute_key) do nothing;

insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.name, attr.key, attr.dtype::attribute_data_type_enum, attr.required, attr.filterable, attr.opts, attr.sort_order
from category c
cross join (values
  ('Equipment Type', 'equipment_type', 'select', true, true, '["tractor","plough","harvester","pump","sprayer","other"]'::jsonb, 1)
) as attr(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'technical-services'
on conflict (category_id, attribute_key) do nothing;

-- =============================================================================
-- Category attributes for institutional product categories
-- =============================================================================

insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.name, attr.key, attr.dtype::attribute_data_type_enum, attr.required, attr.filterable, attr.opts, attr.sort_order
from category c
cross join (values
  ('Loan Type', 'loan_type', 'select', true, true, '["personal","business","asset_finance","working_capital","development"]'::jsonb, 1),
  ('Secured', 'secured', 'boolean', false, true, null::jsonb, 2),
  ('Min Loan Amount', 'min_loan_amount', 'number', false, true, null::jsonb, 3),
  ('Max Loan Amount', 'max_loan_amount', 'number', false, true, null::jsonb, 4)
) as attr(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'loans'
on conflict (category_id, attribute_key) do nothing;

insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.name, attr.key, attr.dtype::attribute_data_type_enum, attr.required, attr.filterable, attr.opts, attr.sort_order
from category c
cross join (values
  ('Coverage Type', 'coverage_type', 'select', true, true, '["crop","livestock","equipment","life","health","property"]'::jsonb, 1),
  ('Covered Risks', 'covered_risks', 'text', false, true, null::jsonb, 2)
) as attr(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'insurance-products'
on conflict (category_id, attribute_key) do nothing;

-- =============================================================================
-- Category relationships for cross-market discovery
-- =============================================================================

-- Dairy cattle → dairy feeds, vet, insurance, financing
insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 1
from category s, category t
where s.slug = 'cattle' and t.slug = 'veterinary-services'
on conflict do nothing;

insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 2
from category s, category t
where s.slug = 'cattle' and t.slug = 'insurance-products'
on conflict do nothing;

insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 3
from category s, category t
where s.slug = 'cattle' and t.slug = 'loans'
on conflict do nothing;

-- Poultry → feeds, insurance
insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 1
from category s, category t
where s.slug = 'poultry' and t.slug = 'insurance-products'
on conflict do nothing;

-- Crops → insurance, loans, soil testing
insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 1
from category s, category t
where s.slug = 'crops-produce' and t.slug = 'insurance-products'
on conflict do nothing;

insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 2
from category s, category t
where s.slug = 'crops-produce' and t.slug = 'loans'
on conflict do nothing;

insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, 'bidirectional', 'Related services & products', 3
from category s, category t
where s.slug = 'crops-produce' and t.slug = 'agronomy-crop-services'
on conflict do nothing;
-- Migration 202: Add category_type to category table for tailored forms
--
-- Enables category-tailored form fields in the listing creation UI.
-- Each category type (produce, livestock, services, equipment, inputs,
-- institutional) drives a different set of form fields, labels, units,
-- and condition options.
--
-- Backward compatible: default 'produce' for all existing categories.

-- 1. Add category_type column
alter table category add column if not exists category_type text not null default 'produce';

-- 2. CHECK: category_type must be one of the six valid values
alter table category add constraint category_type_check
  check (category_type in ('produce', 'livestock', 'services', 'equipment', 'inputs', 'institutional'));

-- 3. Backfill category_type from existing structure
-- Services: categories with listing_type = 'services' or applicable_offering_family = 'professional_service'
update category set category_type = 'services'
where listing_type = 'services' or applicable_offering_family = 'professional_service';

-- Institutional: categories with listing_type = 'finance' or applicable_offering_family = 'institutional_offer'
update category set category_type = 'institutional'
where listing_type = 'finance' or applicable_offering_family = 'institutional_offer';

-- Livestock: children of top-level livestock/poultry/dairy categories
update category set category_type = 'livestock'
where parent_id in (
  select id from category where slug in ('livestock', 'poultry', 'dairy-animal-products')
);
-- Also set the top-level categories themselves
update category set category_type = 'livestock'
where slug in ('livestock', 'poultry', 'dairy-animal-products');

-- Equipment: children of equipment-machinery
update category set category_type = 'equipment'
where parent_id in (select id from category where slug = 'equipment-machinery')
   or slug = 'equipment-machinery';

-- Inputs: children of agricultural-inputs
update category set category_type = 'inputs'
where parent_id in (select id from category where slug = 'agricultural-inputs')
   or slug = 'agricultural-inputs';

-- 4. Index for fast lookup
create index if not exists idx_category_type on category(category_type);

-- 5. Comment
comment on column category.category_type is
  'Form tailoring type: produce, livestock, services, equipment, inputs, institutional. Drives which fields appear in the listing creation form. Spec §5.24.2.';
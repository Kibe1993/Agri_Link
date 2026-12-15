-- Migration 78: Add applicable_offering_family to category (Correction 11)
-- Existing categories default to 'physical_product' (backward compatible).

alter table category
  add column applicable_offering_family offering_family_enum
  not null default 'physical_product';

create index idx_category_offering_family
  on category(applicable_offering_family);
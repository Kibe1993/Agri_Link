-- Create offering_family_enum — shared dependency (Correction 12).
-- Must precede migrations 77 (listing.offering_family) and 78 (category.applicable_offering_family).
-- Rollback: DROP TYPE offering_family_enum (safe — no existing data references it).

create type offering_family_enum as enum (
  'physical_product',
  'professional_service',
  'institutional_offer'
);

comment on type offering_family_enum is 'Offering families: physical_product (listings), professional_service (service_offerings), institutional_offer (institutional_offerings). Used to route cross-market discovery queries to the correct offering table.';
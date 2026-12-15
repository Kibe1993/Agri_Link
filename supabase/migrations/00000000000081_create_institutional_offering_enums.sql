-- Migration 81: Create institutional offering enums (Correction 9 — no in_app_application)
-- institutional_offering_type_enum: types of institutional financial products
-- application_method_enum: Correction 9 — external_redirect and contact_enquiry ONLY

create type institutional_offering_type_enum as enum (
  'loan',
  'financing_programme',
  'savings_product',
  'insurance_product',
  'cooperative_programme',
  'grant_initiative'
);

create type application_method_enum as enum (
  'external_redirect',
  'contact_enquiry'
);
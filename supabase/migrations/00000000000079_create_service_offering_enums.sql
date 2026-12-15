-- Migration 79: Create service offering enums
-- service_pricing_model_enum: pricing models for professional service offerings
-- offering_status_enum: shared status lifecycle for service and institutional offerings

create type service_pricing_model_enum as enum (
  'fixed_price',
  'starting_price',
  'hourly_rate',
  'per_acre_rate',
  'per_animal_rate',
  'consultation_fee',
  'quote_required'
);

create type offering_status_enum as enum (
  'draft',
  'awaiting_payment',
  'pending_review',
  'active',
  'rejected',
  'paused',
  'suspended',
  'archived'
);
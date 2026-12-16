-- Migration 109: Make account_type nullable on profile
-- The account_type field is no longer required at registration.
-- Existing values are preserved as an optional legacy field.
-- Commercial permissions are now determined by category-driven classification, not account type.

comment on column profile.account_type is
  'Optional legacy field. No longer required at registration. Commercial permissions are determined by category-driven classification (commercial_bracket_id on listing).';

alter table profile alter column account_type drop not null;
alter table profile alter column account_type drop default;
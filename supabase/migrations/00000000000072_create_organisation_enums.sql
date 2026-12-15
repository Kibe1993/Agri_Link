-- Create organisation-related enum types for the expanded marketplace.
-- All types are new — no existing data references them.
-- Rollback: DROP TYPE for all five (safe — no existing data).

-- Organisation types: distinguishes businesses, suppliers, professional practices,
-- institutions (SACCOs, banks, insurance), cooperatives, and development organisations.
create type organisation_type_enum as enum (
  'business',
  'supplier',
  'professional_practice',
  'veterinary_clinic',
  'sacco',
  'bank',
  'microfinance',
  'insurance',
  'cooperative',
  'development_organisation',
  'programme'
);

-- Organisation lifecycle status.
create type organisation_status_enum as enum (
  'active',
  'suspended',
  'dissolved'
);

-- Organisation membership roles (Correction 7: role restrictions enforced in service layer).
-- Hierarchy: owner > administrator > manager > staff_member, listing_manager, authorised_representative
create type organisation_role_enum as enum (
  'owner',
  'administrator',
  'manager',
  'staff_member',
  'listing_manager',
  'authorised_representative'
);

-- Membership lifecycle status.
create type member_status_enum as enum (
  'active',
  'invited',
  'removed'
);

-- Invitation lifecycle status (Correction 7: single-use enforcement).
create type invitation_status_enum as enum (
  'pending',
  'accepted',
  'expired',
  'cancelled'
);

comment on type organisation_type_enum is 'Organisation types: business, supplier, professional_practice, veterinary_clinic, sacco, bank, microfinance, insurance, cooperative, development_organisation, programme.';
comment on type organisation_status_enum is 'Organisation status: active, suspended, dissolved.';
comment on type organisation_role_enum is 'Membership roles: owner (unique per org), administrator, manager, staff_member, listing_manager, authorised_representative.';
comment on type member_status_enum is 'Member status: active, invited, removed.';
comment on type invitation_status_enum is 'Invitation status: pending, accepted, expired, cancelled. Single-use — accepted invitations cannot be reused.';
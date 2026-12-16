-- Migration 119: Add 5-dimensional state columns + classification + pricing snapshot to listing
-- All additive ADD COLUMN. Existing rows get defaults for non-nullable columns.

alter table listing
  add column if not exists commercial_classification boolean not null default true,
  add column if not exists commercial_bracket_id uuid references commercial_pricing_bracket(id) on delete set null,
  add column if not exists payment_state payment_state_enum,
  add column if not exists entitlement_state entitlement_state_enum not null default 'not_applicable',
  add column if not exists verification_state verification_state_enum not null default 'unverified',
  add column if not exists publication_state publication_state_enum,
  add column if not exists pricing_snapshot jsonb,
  add column if not exists material_change_hash text,
  add column if not exists last_reclassified_at timestamptz;

comment on column listing.commercial_classification is
  'Server-determined: true if commercial, false if community. Set by commercial-classification.service, never trusted from browser.';
comment on column listing.commercial_bracket_id is
  'Server-resolved from category_bracket_mapping. Never trusted from browser.';
comment on column listing.payment_state is
  'Payment state: unpaid, pending, paid, failed, refunded, reversed. Separate from moderation and publication.';
comment on column listing.entitlement_state is
  'Entitlement state: not_applicable, eligible, consumed, exhausted. Tracks subscription/credit entitlement usage.';
comment on column listing.verification_state is
  'Verification state: unverified, pending, verified, rejected. Activity-specific.';
comment on column listing.publication_state is
  'Publication state: draft, unpublished, published, paused, expired. Separate from payment and moderation.';
comment on column listing.pricing_snapshot is
  'Immutable JSONB snapshot of bracket + token rate at publication time. Never updated after publication.';
comment on column listing.material_change_hash is
  'Hash of listing content for material change detection on edit.';
comment on column listing.last_reclassified_at is
  'Timestamp of last commercial reclassification.';
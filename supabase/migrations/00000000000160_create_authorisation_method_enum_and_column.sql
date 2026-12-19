-- Migration 160: Create authorisation_method_enum type and listing.authorisation_method column
-- Establishes the single source-of-truth column recording WHY a listing was published.
-- Nullable: NULL = not yet authorised, or authorised by a legacy path before this migration.
-- No backfill is performed (Compatibility §4.5.2) — existing published listings remain NULL
-- and are documented as "legacy publication". The column is populated going forward by
-- the authorise_publication RPC (migration 161).

do $$ begin
  create type authorisation_method_enum as enum (
    'credits',
    'direct_payment',
    'free_entitlement',
    'admin_exemption'
  );
exception when duplicate_object then null;
end $$;

alter table listing
  add column if not exists authorisation_method authorisation_method_enum;

comment on column listing.authorisation_method is
  'Single source-of-truth: records which of the four legitimate sources authorised this listing for publication. NULL = not yet authorised or legacy publication before migration 160. Set only by authorise_publication RPC (service_role).';

-- Partial index for fast "authorised" lookups
create index if not exists idx_listing_authorisation_method_not_null
  on listing (authorisation_method)
  where authorisation_method is not null;

-- Extend the enforce_listing_state_not_client_set trigger (migration 125) to also
-- protect authorisation_method from client-side writes.
create or replace function enforce_listing_state_not_client_set()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.role() <> 'service_role' then
    if
      new.commercial_classification is distinct from old.commercial_classification
      or new.commercial_bracket_id is distinct from old.commercial_bracket_id
      or new.payment_state is distinct from old.payment_state
      or new.entitlement_state is distinct from old.entitlement_state
      or new.verification_state is distinct from old.verification_state
      or new.publication_state is distinct from old.publication_state
      or new.pricing_snapshot is distinct from old.pricing_snapshot
      or new.authorisation_method is distinct from old.authorisation_method
    then
      raise exception 'state_columns_server_only: commercial classification, bracket, payment/entitlement/verification/publication state, authorisation_method, and pricing snapshot can only be set by the service layer' using errcode = 'P0003';
    end if;
  end if;
  return new;
end $$;

comment on function enforce_listing_state_not_client_set is
  'Trigger function that rejects client-side updates to server-controlled state columns including authorisation_method. Only service_role can set these.';
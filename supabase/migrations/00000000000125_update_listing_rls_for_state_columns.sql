-- Migration 125: Update listing RLS for state columns (column-level protection)
-- Defense in depth: prevents browser/client from setting state columns directly.
-- The service layer already blocks this, but RLS adds a second guard via trigger.

create or replace function enforce_listing_state_not_client_set()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  -- Only service_role can set state columns directly
  -- auth.role() returns 'service_role' for service key, 'authenticated'/'anon' for client keys
  if auth.role() <> 'service_role' then
    -- check if any state column is being changed
    if
      new.commercial_classification is distinct from old.commercial_classification
      or new.commercial_bracket_id is distinct from old.commercial_bracket_id
      or new.payment_state is distinct from old.payment_state
      or new.entitlement_state is distinct from old.entitlement_state
      or new.verification_state is distinct from old.verification_state
      or new.publication_state is distinct from old.publication_state
      or new.pricing_snapshot is distinct from old.pricing_snapshot
    then
      raise exception 'state_columns_server_only: commercial classification, bracket, payment/entitlement/verification/publication state, and pricing snapshot can only be set by the service layer' using errcode = 'P0003';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_enforce_listing_state_server_only on listing;
create trigger trg_enforce_listing_state_server_only
  before update on listing
  for each row
  execute function enforce_listing_state_not_client_set();

comment on trigger trg_enforce_listing_state_server_only on listing is
  'Defense in depth: prevents browser/client from directly setting commercial_classification, commercial_bracket_id, payment_state, entitlement_state, verification_state, publication_state, or pricing_snapshot. Only service_role can set these columns.';
comment on function enforce_listing_state_not_client_set is
  'Trigger function that rejects client-side updates to server-controlled state columns.';
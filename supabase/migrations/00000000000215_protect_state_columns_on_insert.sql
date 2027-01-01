-- Migration 215: Add BEFORE INSERT trigger on listing to protect state columns
-- Fixes: D5 — commercial_classification not protected on INSERT (only UPDATE trigger existed).
-- A client could insert a listing with commercial_classification: false via direct Supabase,
-- bypassing all fees. This trigger prevents that.

-- The existing trigger function enforce_listing_state_not_client_set (migration 125)
-- compares NEW vs OLD, which doesn't work for INSERT (there is no OLD).
-- We need a separate INSERT trigger function that checks for non-null state columns
-- on insert (only service-role should set them).

create or replace function enforce_listing_state_not_client_set_on_insert()
returns trigger
language plpgsql
security definer
as $$
begin
  -- State columns must be NULL on client inserts. The service layer
  -- (enrichCreatedListing) sets them after classifyListing runs.
  -- If a client tries to set any of these on INSERT, reject.
  if
    new.commercial_classification is not null
    or new.commercial_bracket_id is not null
    or new.payment_state is not null
    or new.entitlement_state is not null
    or new.verification_state is not null
    or new.publication_state is not null
    or new.pricing_snapshot is not null
  then
    -- Allow if the caller is service role (bypasses RLS → also bypasses this check
    -- because the trigger function is SECURITY DEFINER and we check current_setting).
    if current_setting('role', true) = 'service_role' then
      return new;
    end if;
    raise exception 'state_columns_server_only: state columns cannot be set on insert by non-service-role'
      using errcode = 'P0003';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_listing_state_on_insert on listing;
create trigger trg_enforce_listing_state_on_insert
  before insert on listing
  for each row
  execute function enforce_listing_state_not_client_set_on_insert();

-- Also protect posting_activity on UPDATE (fixes V7).
-- Recreate the UPDATE trigger function to include posting_activity.
create or replace function enforce_listing_state_not_client_set()
returns trigger
language plpgsql
security definer
as $$
begin
  if
    new.commercial_classification is distinct from old.commercial_classification
    or new.commercial_bracket_id is distinct from old.commercial_bracket_id
    or new.payment_state is distinct from old.payment_state
    or new.entitlement_state is distinct from old.entitlement_state
    or new.verification_state is distinct from old.verification_state
    or new.publication_state is distinct from old.publication_state
    or new.pricing_snapshot is distinct from old.pricing_snapshot
    or new.posting_activity is distinct from old.posting_activity
  then
    if current_setting('role', true) = 'service_role' then
      return new;
    end if;
    raise exception 'state_columns_server_only: state columns can only be changed by server-side operations'
      using errcode = 'P0003';
  end if;
  return new;
end;
$$;

-- The existing UPDATE trigger trg_enforce_listing_state_server_only (migration 125)
-- now uses the updated function. No need to drop/recreate the trigger itself.

notify pgrst, 'reload schema';
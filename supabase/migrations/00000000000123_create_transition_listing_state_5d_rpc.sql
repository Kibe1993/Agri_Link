-- Migration 123: Create transition_listing_state_5d RPC
-- Atomic 5-dimensional state transition with combination validation.
-- Security definer — called from service layer with service-role client.

create or replace function transition_listing_state_5d(
  p_listing_id uuid,
  p_payment_state payment_state_enum default null,
  p_entitlement_state entitlement_state_enum default null,
  p_verification_state verification_state_enum default null,
  p_moderation_state text default null,
  p_publication_state publication_state_enum default null,
  p_actor uuid default null,
  p_reason text default null
)
returns listing
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_listing listing;
  v_new_payment payment_state_enum;
  v_new_entitlement entitlement_state_enum;
  v_new_verification verification_state_enum;
  v_new_moderation text;
  v_new_publication publication_state_enum;
  v_is_commercial boolean;
  v_old_status listing_status_enum;
begin
  -- lock the listing row for atomic update
  select * into v_listing from listing where id = p_listing_id for update;

  if not found then
    raise exception 'listing_not_found' using errcode = 'P0002';
  end if;

  -- coalesce new values with existing
  v_new_payment := coalesce(p_payment_state, v_listing.payment_state);
  v_new_entitlement := coalesce(p_entitlement_state, v_listing.entitlement_state);
  v_new_verification := coalesce(p_verification_state, v_listing.verification_state);
  v_new_moderation := coalesce(p_moderation_state, v_listing.moderation_status::text);
  v_new_publication := coalesce(p_publication_state, v_listing.publication_state);
  v_is_commercial := v_listing.commercial_classification;
  v_old_status := v_listing.status;

  -- validate state combination (non-contradictory rules)
  -- Rule 1: Cannot publish commercial listing without payment
  if v_is_commercial and v_new_publication = 'published' and v_new_payment <> 'paid' then
    raise exception 'invalid_state_combination: cannot publish commercial listing without paid payment' using errcode = 'P0003';
  end if;

  -- Rule 2: Cannot publish if moderation rejected
  if v_new_moderation = 'rejected' and v_new_publication = 'published' then
    raise exception 'invalid_state_combination: cannot publish rejected listing' using errcode = 'P0003';
  end if;

  -- Rule 3: Cannot publish if moderation suspended
  if v_new_moderation = 'suspended' and v_new_publication = 'published' then
    raise exception 'invalid_state_combination: cannot publish suspended listing' using errcode = 'P0003';
  end if;

  -- Rule 4: Cannot publish if verification pending and commercial
  if v_is_commercial and v_new_publication = 'published' and v_new_verification = 'pending' then
    raise exception 'invalid_state_combination: cannot publish commercial listing with pending verification' using errcode = 'P0003';
  end if;

  -- Rule 5: Cannot publish if payment failed
  if v_new_payment = 'failed' and v_new_publication = 'published' then
    raise exception 'invalid_state_combination: cannot publish listing with failed payment' using errcode = 'P0003';
  end if;

  -- Rule 6: Cannot publish if payment refunded
  if v_new_payment = 'refunded' and v_new_publication = 'published' then
    raise exception 'invalid_state_combination: cannot publish listing with refunded payment' using errcode = 'P0003';
  end if;

  -- Rule 7: Entitlement consumed requires payment paid or not applicable
  if v_new_entitlement = 'consumed' and v_new_payment not in ('paid', 'unpaid') and v_is_commercial then
    raise exception 'invalid_state_combination: consumed entitlement with invalid payment state' using errcode = 'P0003';
  end if;

  -- perform the update (only non-null dimensions)
  update listing set
    payment_state = v_new_payment,
    entitlement_state = v_new_entitlement,
    verification_state = v_new_verification,
    moderation_status = v_new_moderation::moderation_status_enum,
    publication_state = v_new_publication,
    updated_at = now()
  where id = p_listing_id
  returning * into v_listing;

  -- record history
  insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
  values (
    p_listing_id,
    v_old_status,
    v_listing.status,
    coalesce(p_actor::text, 'system'),
    p_reason
  );

  return v_listing;
end $$;

comment on function transition_listing_state_5d is
  'Atomic 5-dimensional listing state transition with combination validation. Security definer. Called from service layer with ownership verification.';
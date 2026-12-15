-- Migration 95: Create offering status transition RPCs
-- Dependencies: migration 80 (service_offering table), migration 82 (institutional_offering table)
-- Mirrors transition_listing_status RPC pattern (migration 23).
-- Valid transitions for offering_status_enum:
--   draft → awaiting_payment, pending_review, suspended
--   awaiting_payment → pending_review, draft, suspended
--   pending_review → active, rejected, suspended
--   rejected → draft, suspended
--   active → paused, suspended, archived
--   paused → active, suspended
--   suspended → active, draft, paused

-- =============================================================================
-- transition_service_offering_status
-- =============================================================================

create or replace function transition_service_offering_status(
  p_offering_id uuid,
  p_new_status offering_status_enum,
  p_actor text,
  p_reason text default null
)
returns offering_status_enum
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_status offering_status_enum;
  v_valid boolean := false;
begin
  select status into v_current_status
  from service_offering
  where id = p_offering_id
  for update;

  if not found then
    raise exception 'Service offering not found: %', p_offering_id
      using errcode = 'P0002';
  end if;

  v_valid := case
    when v_current_status = 'draft' and p_new_status in ('awaiting_payment', 'pending_review', 'suspended') then true
    when v_current_status = 'awaiting_payment' and p_new_status in ('pending_review', 'draft', 'suspended') then true
    when v_current_status = 'pending_review' and p_new_status in ('active', 'rejected', 'suspended') then true
    when v_current_status = 'rejected' and p_new_status in ('draft', 'suspended') then true
    when v_current_status = 'active' and p_new_status in ('paused', 'suspended', 'archived') then true
    when v_current_status = 'paused' and p_new_status in ('active', 'suspended') then true
    when v_current_status = 'suspended' and p_new_status in ('active', 'draft', 'paused') then true
    else false
  end;

  if not v_valid then
    raise exception 'Invalid transition from "%" to "%"', v_current_status, p_new_status
      using errcode = 'P0003';
  end if;

  update service_offering
  set status = p_new_status
  where id = p_offering_id;

  insert into service_offering_status_history (service_offering_id, from_status, to_status, changed_by, reason)
  values (p_offering_id, v_current_status, p_new_status, p_actor, p_reason);

  return p_new_status;
end;
$$;

grant execute on function transition_service_offering_status(uuid, offering_status_enum, text, text) to authenticated;

-- =============================================================================
-- transition_institutional_offering_status
-- =============================================================================

create or replace function transition_institutional_offering_status(
  p_offering_id uuid,
  p_new_status offering_status_enum,
  p_actor text,
  p_reason text default null
)
returns offering_status_enum
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_status offering_status_enum;
  v_valid boolean := false;
begin
  select status into v_current_status
  from institutional_offering
  where id = p_offering_id
  for update;

  if not found then
    raise exception 'Institutional offering not found: %', p_offering_id
      using errcode = 'P0002';
  end if;

  v_valid := case
    when v_current_status = 'draft' and p_new_status in ('awaiting_payment', 'pending_review', 'suspended') then true
    when v_current_status = 'awaiting_payment' and p_new_status in ('pending_review', 'draft', 'suspended') then true
    when v_current_status = 'pending_review' and p_new_status in ('active', 'rejected', 'suspended') then true
    when v_current_status = 'rejected' and p_new_status in ('draft', 'suspended') then true
    when v_current_status = 'active' and p_new_status in ('paused', 'suspended', 'archived') then true
    when v_current_status = 'paused' and p_new_status in ('active', 'suspended') then true
    when v_current_status = 'suspended' and p_new_status in ('active', 'draft', 'paused') then true
    else false
  end;

  if not v_valid then
    raise exception 'Invalid transition from "%" to "%"', v_current_status, p_new_status
      using errcode = 'P0003';
  end if;

  update institutional_offering
  set status = p_new_status
  where id = p_offering_id;

  insert into institutional_offering_status_history (institutional_offering_id, from_status, to_status, changed_by, reason)
  values (p_offering_id, v_current_status, p_new_status, p_actor, p_reason);

  return p_new_status;
end;
$$;

grant execute on function transition_institutional_offering_status(uuid, offering_status_enum, text, text) to authenticated;
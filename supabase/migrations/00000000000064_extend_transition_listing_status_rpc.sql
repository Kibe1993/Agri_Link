-- D7-007: extend transition_listing_status RPC for queue enqueue
-- §5.8.1 R3 (publication triggers async matching — enqueue on active)
-- §5.8.1 R8 (expired/sold/suspended/removed don't enqueue)
-- §5.8.1 R12 (prohibition: blocking publication — enqueue is atomic, doesn't delay)

create or replace function transition_listing_status(
  p_listing_id uuid,
  p_new_status text,
  p_actor text,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_status listing_status_enum;
  v_valid boolean := false;
begin
  select status into v_current_status
  from listing
  where id = p_listing_id
  for update;

  if not found then
    raise exception 'Listing not found: %', p_listing_id
      using errcode = 'P0002';
  end if;

  v_valid := case
    when v_current_status = 'draft' and p_new_status in ('awaiting_payment', 'suspended') then true
    when v_current_status = 'awaiting_payment' and p_new_status in ('payment_processing', 'pending_review', 'draft', 'suspended') then true
    when v_current_status = 'payment_processing' and p_new_status in ('pending_review', 'active', 'awaiting_payment', 'suspended') then true
    when v_current_status = 'pending_review' and p_new_status in ('active', 'rejected', 'corrections_requested', 'suspended') then true
    when v_current_status = 'corrections_requested' and p_new_status in ('draft', 'suspended') then true
    when v_current_status = 'active' and p_new_status in ('sold', 'expired', 'suspended', 'paused') then true
    when v_current_status = 'rejected' and p_new_status in ('draft', 'suspended') then true
    when v_current_status = 'sold' and p_new_status = '__none__' then true
    when v_current_status = 'expired' and p_new_status in ('awaiting_payment', 'suspended') then true
    when v_current_status = 'paused' and p_new_status in ('active', 'suspended') then true
    when v_current_status = 'suspended' and p_new_status in ('active', 'draft', 'paused') then true
    else false
  end;

  if not v_valid then
    raise exception 'Invalid transition from "%" to "%"', v_current_status, p_new_status
      using errcode = 'P0003';
  end if;

  update listing
  set status = p_new_status::listing_status_enum
  where id = p_listing_id;

  insert into listing_status_history (listing_id, from_status, to_status, changed_by, reason)
  values (p_listing_id, v_current_status, p_new_status::listing_status_enum, p_actor, p_reason);

  -- Enqueue saved-search matching only when listing becomes active
  if p_new_status = 'active' then
    insert into saved_search_match_queue (listing_id)
    values (p_listing_id)
    on conflict (listing_id) do nothing;
  end if;

  return p_new_status;
end;
$$;

grant execute on function transition_listing_status(uuid, text, text, text) to authenticated;
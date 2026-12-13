-- P4-007: Atomic primary promotion RPCs
-- Spec: §5.6.1 R8 (single primary via DB constraint)
-- Spec: §5.6.1 R9 (atomic primary promotion on delete)
-- Fix: F4.6, F4.7

-- Promote the lowest display_order image to primary after the current primary is deleted
create or replace function promote_next_primary(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Demote all primaries (should be none after delete, but safety)
  update listing_image set is_primary = false
    where listing_id = p_listing_id and is_primary = true;

  -- Promote the lowest display_order image
  update listing_image set is_primary = true
    where id = (
      select id from listing_image
      where listing_id = p_listing_id
      order by display_order asc
      limit 1
    );
end;
$$;

-- Promote a specific image to primary (demotes all others first)
create or replace function promote_primary(p_listing_id uuid, p_image_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Verify the image belongs to this listing
  if not exists (select 1 from listing_image where id = p_image_id and listing_id = p_listing_id) then
    raise exception 'Image does not belong to this listing'
      using errcode = 'P0002';
  end if;

  -- Demote all primaries for this listing
  update listing_image set is_primary = false
    where listing_id = p_listing_id and is_primary = true;

  -- Promote the specified image
  update listing_image set is_primary = true
    where id = p_image_id;
end;
$$;

-- Grant execute to authenticated role
grant execute on function promote_next_primary(uuid) to authenticated;
grant execute on function promote_primary(uuid, uuid) to authenticated;
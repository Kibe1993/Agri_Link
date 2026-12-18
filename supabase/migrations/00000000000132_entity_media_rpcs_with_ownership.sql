-- Migration 132: Recreate entity media RPCs with ownership verification + safe search_path
-- Fixes: SEC-002 (CRITICAL) — promote_entity_primary, promote_next_entity_primary,
-- reorder_entity_media were granted to authenticated with no ownership check (IDOR).
-- Also fixes: search_path was `public` only (missing pg_catalog).
--
-- What: Drops and recreates all 3 functions with a new p_actor_profile_id parameter
--       and inline ownership verification. Grants EXECUTE to authenticated (owners),
--       revokes from public.
-- Why:  Any authenticated user could promote/reorder media on ANY entity. The new
--       p_actor_profile_id is verified against the entity's owning profile via a
--       subquery matching the RLS ownership pattern from migration 126.
-- Affects: 3 functions. Callers (media.service.ts) must be updated to pass the new param.
-- Existing data: No data affected — function signature change only.
-- Downtime: Brief lock on entity_media during function swap (sub-second).
-- Rollback: Recreate functions from migration 128 (without p_actor_profile_id).
-- Verify: Non-owner calling promote_entity_primary → P0003 not_authorized.

-- Drop existing functions (cascades grants)
drop function if exists promote_entity_primary(text, uuid, uuid);
drop function if exists promote_next_entity_primary(text, uuid);
drop function if exists reorder_entity_media(text, uuid, uuid[]);

-- Recreate with ownership verification + safe search_path
create or replace function promote_entity_primary(
  p_entity_type text,
  p_entity_id uuid,
  p_media_id uuid,
  p_actor_profile_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_media_type text;
  v_is_owner boolean;
begin
  -- Verify ownership via the authoritative database relationship
  select exists(
    select 1 from entity_media em
    where em.id = p_media_id and em.entity_type = p_entity_type and em.entity_id = p_entity_id
  ) into v_is_owner;

  if not v_is_owner then
    raise exception 'Media % not found for entity %/%', p_media_id, p_entity_type, p_entity_id
      using errcode = 'P0002';
  end if;

  -- Verify the actor owns this entity
  perform 1 where (
    (p_entity_type = 'listing' and exists (
      select 1 from listing l where l.id = p_entity_id and l.seller_profile_id = p_actor_profile_id
    ))
    or (p_entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = p_entity_id and so.provider_profile_id = p_actor_profile_id
    ))
    or (p_entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = p_entity_id and io.created_by = p_actor_profile_id
    ))
  );

  if not found then
    raise exception 'not_authorized: actor does not own this entity'
      using errcode = 'P0003';
  end if;

  select media_type into v_media_type
  from entity_media
  where id = p_media_id and entity_type = p_entity_type and entity_id = p_entity_id;

  if v_media_type = 'document' then
    raise exception 'Documents cannot be primary'
      using errcode = 'P0003';
  end if;

  -- Demote all existing primaries for this entity
  update entity_media
  set is_primary = false
  where entity_type = p_entity_type and entity_id = p_entity_id and is_primary = true;

  -- Promote the specified media
  update entity_media
  set is_primary = true
  where id = p_media_id;
end;
$$;

create or replace function promote_next_entity_primary(
  p_entity_type text,
  p_entity_id uuid,
  p_actor_profile_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_next_id uuid;
begin
  -- Verify the actor owns this entity
  perform 1 where (
    (p_entity_type = 'listing' and exists (
      select 1 from listing l where l.id = p_entity_id and l.seller_profile_id = p_actor_profile_id
    ))
    or (p_entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = p_entity_id and so.provider_profile_id = p_actor_profile_id
    ))
    or (p_entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = p_entity_id and io.created_by = p_actor_profile_id
    ))
  );

  if not found then
    raise exception 'not_authorized: actor does not own this entity'
      using errcode = 'P0003';
  end if;

  select id into v_next_id
  from entity_media
  where entity_type = p_entity_type
    and entity_id = p_entity_id
    and media_type in ('image', 'video')
  order by display_order asc, created_at asc
  limit 1;

  if v_next_id is not null then
    update entity_media
    set is_primary = true
    where id = v_next_id and entity_type = p_entity_type and entity_id = p_entity_id;
  end if;
end;
$$;

create or replace function reorder_entity_media(
  p_entity_type text,
  p_entity_id uuid,
  p_ordered_ids uuid[],
  p_actor_profile_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  i integer;
begin
  -- Verify the actor owns this entity
  perform 1 where (
    (p_entity_type = 'listing' and exists (
      select 1 from listing l where l.id = p_entity_id and l.seller_profile_id = p_actor_profile_id
    ))
    or (p_entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = p_entity_id and so.provider_profile_id = p_actor_profile_id
    ))
    or (p_entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = p_entity_id and io.created_by = p_actor_profile_id
    ))
  );

  if not found then
    raise exception 'not_authorized: actor does not own this entity'
      using errcode = 'P0003';
  end if;

  for i in 1..array_length(p_ordered_ids, 1) loop
    update entity_media
    set display_order = i - 1
    where id = p_ordered_ids[i]
      and entity_type = p_entity_type
      and entity_id = p_entity_id;
  end loop;
end;
$$;

-- Grant to authenticated (owners pass p_actor_profile_id); revoke from public
grant execute on function promote_entity_primary(text, uuid, uuid, uuid) to authenticated;
grant execute on function promote_next_entity_primary(text, uuid, uuid) to authenticated;
grant execute on function reorder_entity_media(text, uuid, uuid[], uuid) to authenticated;

revoke execute on function promote_entity_primary(text, uuid, uuid, uuid) from public;
revoke execute on function promote_next_entity_primary(text, uuid, uuid) from public;
revoke execute on function reorder_entity_media(text, uuid, uuid[], uuid) from public;
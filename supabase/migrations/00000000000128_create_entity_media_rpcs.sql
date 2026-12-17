-- Migration 128: Entity-scoped RPCs and triggers for entity_media
-- Additive: creates new functions/triggers, does not modify existing ones.

-- promote_entity_primary: promote a specific media as primary for an entity
create or replace function promote_entity_primary(
  p_entity_type text,
  p_entity_id uuid,
  p_media_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_media_type text;
begin
  select media_type into v_media_type
  from entity_media
  where id = p_media_id and entity_type = p_entity_type and entity_id = p_entity_id;

  if not found then
    raise exception 'Media % not found for entity %/%', p_media_id, p_entity_type, p_entity_id
      using errcode = 'P0002';
  end if;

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

-- promote_next_entity_primary: auto-promote the lowest-display_order image/video after a delete
create or replace function promote_next_entity_primary(
  p_entity_type text,
  p_entity_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next_id uuid;
begin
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

-- enforce_entity_media_limits: trigger to enforce per-entity count limits
create or replace function enforce_entity_media_limits()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_image_count integer;
  v_video_count integer;
  v_doc_count integer;
  v_total_count integer;
begin
  select
    count(*) filter (where media_type = 'image'),
    count(*) filter (where media_type = 'video'),
    count(*) filter (where media_type = 'document'),
    count(*)
  into v_image_count, v_video_count, v_doc_count, v_total_count
  from entity_media
  where entity_type = new.entity_type and entity_id = new.entity_id;

  if new.media_type = 'image' and v_image_count >= 10 then
    raise exception 'Image limit (10) reached for this entity'
      using errcode = 'P0003';
  end if;

  if new.media_type = 'video' and v_video_count >= 3 then
    raise exception 'Video limit (3) reached for this entity'
      using errcode = 'P0003';
  end if;

  if new.media_type = 'document' and v_doc_count >= 5 then
    raise exception 'Document limit (5) reached for this entity'
      using errcode = 'P0003';
  end if;

  if v_total_count >= 15 then
    raise exception 'Total media limit (15) reached for this entity'
      using errcode = 'P0003';
  end if;

  return new;
end;
$$;

create trigger trg_enforce_entity_media_limits
  before insert on entity_media
  for each row execute function enforce_entity_media_limits();

-- reorder_entity_media: update display_order atomically
create or replace function reorder_entity_media(
  p_entity_type text,
  p_entity_id uuid,
  p_ordered_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  i integer;
begin
  for i in 1..array_length(p_ordered_ids, 1) loop
    update entity_media
    set display_order = i - 1
    where id = p_ordered_ids[i]
      and entity_type = p_entity_type
      and entity_id = p_entity_id;
  end loop;
end;
$$;

grant execute on function promote_entity_primary(text, uuid, uuid) to authenticated;
grant execute on function promote_next_entity_primary(text, uuid) to authenticated;
grant execute on function reorder_entity_media(text, uuid, uuid[]) to authenticated;

revoke execute on function promote_entity_primary(text, uuid, uuid) from public;
revoke execute on function promote_next_entity_primary(text, uuid) from public;
revoke execute on function reorder_entity_media(text, uuid, uuid[]) from public;
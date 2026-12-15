-- R1: Fix schema drift in saved-search matching RPCs (loophole L4)
-- Migration 00000000000063 referenced the legacy `county` table, `listing.location_id`,
-- and a non-existent `listing.locality` column. Both RPCs threw
-- `column "locality" does not exist` at runtime.
-- This migration rewrites both RPCs to use the new geo model introduced in
-- migrations 46-48: `geographical_entity` hierarchy + `listing.geo_entity_id` +
-- `listing.geo_point geography(Point, 4326)` + PostGIS `ST_DWithin`.
--
-- Spec: §5.1 (Saved-Search Geographic Matching) — prohibits references to
-- `county` table, `listing.location_id`, and `listing.locality` in any code path.
-- Additive-only: no DROP TABLE, no ALTER TABLE. RPC signatures preserved verbatim.

-- ---------------------------------------------------------------------------
-- Helper: geo_entity_is_descendant_of
-- Returns true if p_candidate is p_ancestor or a descendant of p_ancestor
-- by walking geographical_entity.parent_id up to root.
-- Both null → true (no constraint). Exactly one null → false (no match).
-- Internal: used only within security-definer RPCs, no grant to authenticated.
-- ---------------------------------------------------------------------------
create or replace function geo_entity_is_descendant_of(
  p_candidate uuid,
  p_ancestor uuid
)
returns boolean
language plpgsql
stable
as $$
declare
  v_current uuid;
begin
  if p_ancestor is null and p_candidate is null then
    return true;
  end if;
  if p_ancestor is null or p_candidate is null then
    return false;
  end if;
  if p_candidate = p_ancestor then
    return true;
  end if;
  v_current := p_candidate;
  while v_current is not null loop
    select parent_id into v_current from geographical_entity where id = v_current;
    if v_current = p_ancestor then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

-- ---------------------------------------------------------------------------
-- Direction A: match_listings_for_saved_search
-- Find existing active listings matching a saved search's criteria.
-- Signature preserved: (p_saved_search_id uuid) returns table(listing_id uuid, relevance_score numeric, explanation text)
-- ---------------------------------------------------------------------------
create or replace function match_listings_for_saved_search(
  p_saved_search_id uuid
)
returns table (
  listing_id uuid,
  relevance_score numeric,
  explanation text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_criteria jsonb;
  v_preferences jsonb;
  v_category_id text;
  v_min_price numeric;
  v_max_price numeric;
  v_geo_entity_id uuid;
  v_radius_km numeric;
  v_origin_point geography(Point, 4326);
begin
  select search_criteria, preferences
  into v_criteria, v_preferences
  from saved_search
  where id = p_saved_search_id and is_paused = false;

  if not found then
    return;
  end if;

  v_category_id := v_criteria->>'category_id';
  v_min_price := (v_criteria->>'min_price')::numeric;
  v_max_price := (v_criteria->>'max_price')::numeric;
  v_geo_entity_id := (v_criteria->>'geo_entity_id')::uuid;
  v_radius_km := (v_criteria->>'radius_km')::numeric;

  -- Resolve origin point for radius search from the geo entity centroid
  if v_geo_entity_id is not null then
    select geo_point into v_origin_point
    from geographical_entity
    where id = v_geo_entity_id;
  end if;

  return query
  select
    l.id,
    0.5::numeric as relevance_score,
    'Matched saved search criteria'::text as explanation
  from listing l
  where l.status = 'active'
    and (v_category_id is null or l.category_id = v_category_id::uuid)
    and (v_min_price is null or l.price >= v_min_price)
    and (v_max_price is null or l.price <= v_max_price)
    and (
      v_geo_entity_id is null
      or l.geo_entity_id = v_geo_entity_id
      or geo_entity_is_descendant_of(l.geo_entity_id, v_geo_entity_id)
    )
    and (
      v_radius_km is null
      or v_origin_point is null
      or (l.geo_point is not null and st_dwithin(l.geo_point, v_origin_point, v_radius_km * 1000))
    )
  order by l.created_at desc
  limit 100;

  -- Insert match records (dedup via ON CONFLICT DO NOTHING)
  insert into saved_search_match (saved_search_id, listing_id, relevance_score, explanation)
  select
    p_saved_search_id,
    l.id,
    0.5::numeric,
    'Matched saved search criteria'
  from listing l
  where l.status = 'active'
    and (v_category_id is null or l.category_id = v_category_id::uuid)
    and (v_min_price is null or l.price >= v_min_price)
    and (v_max_price is null or l.price <= v_max_price)
    and (
      v_geo_entity_id is null
      or l.geo_entity_id = v_geo_entity_id
      or geo_entity_is_descendant_of(l.geo_entity_id, v_geo_entity_id)
    )
    and (
      v_radius_km is null
      or v_origin_point is null
      or (l.geo_point is not null and st_dwithin(l.geo_point, v_origin_point, v_radius_km * 1000))
    )
  order by l.created_at desc
  limit 100
  on conflict (saved_search_id, listing_id) do nothing;
end;
$$;

-- ---------------------------------------------------------------------------
-- Direction B: match_saved_searches_for_listing
-- Find saved searches whose criteria match a newly-active listing.
-- Signature preserved: (p_listing_id uuid) returns int
-- ---------------------------------------------------------------------------
create or replace function match_saved_searches_for_listing(
  p_listing_id uuid
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
  v_listing record;
begin
  select id, category_id, price, geo_entity_id, geo_point, status
  into v_listing
  from listing
  where id = p_listing_id and status = 'active';

  if not found then
    return 0;
  end if;

  insert into saved_search_match (saved_search_id, listing_id, relevance_score, explanation)
  select
    ss.id,
    p_listing_id,
    0.5::numeric,
    'Matched saved search criteria'
  from saved_search ss
  where ss.is_paused = false
    and (
      (ss.search_criteria->>'category_id') is null
      or ss.search_criteria->>'category_id' = v_listing.category_id::text
    )
    and (
      (ss.search_criteria->>'min_price') is null
      or v_listing.price >= (ss.search_criteria->>'min_price')::numeric
    )
    and (
      (ss.search_criteria->>'max_price') is null
      or v_listing.price <= (ss.search_criteria->>'max_price')::numeric
    )
    and (
      (ss.search_criteria->>'geo_entity_id') is null
      or v_listing.geo_entity_id = (ss.search_criteria->>'geo_entity_id')::uuid
      or geo_entity_is_descendant_of(v_listing.geo_entity_id, (ss.search_criteria->>'geo_entity_id')::uuid)
    )
    and (
      (ss.search_criteria->>'radius_km') is null
      or v_listing.geo_point is null
      or (
        exists (
          select 1
          from geographical_entity ge
          where ge.id = (ss.search_criteria->>'geo_entity_id')::uuid
            and ge.geo_point is not null
            and st_dwithin(v_listing.geo_point, ge.geo_point, (ss.search_criteria->>'radius_km')::numeric * 1000)
        )
      )
    )
  on conflict (saved_search_id, listing_id) do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Grants preserved verbatim (signatures unchanged: 1-param uuid)
grant execute on function match_listings_for_saved_search(uuid) to authenticated;
grant execute on function match_saved_searches_for_listing(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Legacy-reference prohibition (spec §5.1.1 R7):
-- This migration introduces ZERO references to the legacy `county` table,
-- `listing.location_id`, or `listing.locality` column. All geography is
-- resolved via `geographical_entity` + `listing.geo_entity_id` +
-- `listing.geo_point` + PostGIS `ST_DWithin`.
-- ---------------------------------------------------------------------------
-- Migration 184: Add deleted_at IS NULL + publication visibility to SECURITY DEFINER RPCs
--
-- get_discovery_feed, match_listings_for_saved_search, and match_saved_searches_for_listing
-- are SECURITY DEFINER (or service-role-called) and did NOT filter deleted_at, allowing
-- soft-deleted listings to appear in discovery feeds and saved-search matches.
--
-- This migration adds: l.deleted_at IS NULL, l.moderation_status = 'approved',
-- and (l.expires_at is null or l.expires_at > now()) to all listing queries.

-- ============================================================================
-- 1. get_discovery_feed — add deleted_at IS NULL to listing query
-- ============================================================================
create or replace function get_discovery_feed(
  p_buyer_profile_id uuid,
  p_limit int default 20,
  p_offset int default 0,
  p_freshness_days int default 30
) returns json
language plpgsql
stable
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_limit int := least(50, greatest(1, p_limit));
  v_offset int := greatest(0, p_offset);
  v_freshness int := greatest(1, p_freshness_days);
  v_results json;
  v_cross_market json;
begin
  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_results
  from (
    select
      l.id,
      l.slug,
      l.title,
      l.price,
      l.price_unit,
      l.is_featured,
      l.created_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      'physical_product'::text as offering_family,
      p.id as seller_profile_id,
      p.full_name as seller_name
    from listing l
    join profile p on p.id = l.seller_profile_id
    left join category c on c.id = l.category_id
    where l.status = 'active'
      and l.moderation_status = 'approved'
      and l.deleted_at is null
      and (l.expires_at is null or l.expires_at > now())
      and l.created_at > now() - (v_freshness || ' days')::interval
    order by l.created_at desc
    limit v_limit
    offset v_offset
  ) t;

  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_cross_market
  from (
    select
      s.id,
      s.slug,
      s.title,
      s.price,
      null::text as price_unit,
      false as is_featured,
      s.created_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      'professional_service'::text as offering_family,
      s.provider_profile_id as seller_profile_id,
      null::text as seller_name
    from service_offering s
    left join category c on c.id = s.category_id
    where s.status = 'active'
      and s.moderation_status = 'approved'
      and s.created_at > now() - (v_freshness || ' days')::interval
    order by s.created_at desc
    limit v_limit
  ) t;

  return json_build_object(
    'listings', v_results,
    'cross_market', v_cross_market
  );
end;
$$;

grant execute on function get_discovery_feed(uuid, int, int, int) to authenticated;

-- ============================================================================
-- 2. match_listings_for_saved_search — add deleted_at + moderation + expiry filters
-- ============================================================================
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
set search_path = public, extensions, pg_catalog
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
    and l.moderation_status = 'approved'
    and l.deleted_at is null
    and (l.expires_at is null or l.expires_at > now())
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

  insert into saved_search_match (saved_search_id, listing_id, relevance_score, explanation)
  select
    p_saved_search_id,
    l.id,
    0.5::numeric,
    'Matched saved search criteria'
  from listing l
  where l.status = 'active'
    and l.moderation_status = 'approved'
    and l.deleted_at is null
    and (l.expires_at is null or l.expires_at > now())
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

grant execute on function match_listings_for_saved_search(uuid) to authenticated;

-- ============================================================================
-- 3. match_saved_searches_for_listing — add deleted_at + moderation + expiry filters
-- ============================================================================
create or replace function match_saved_searches_for_listing(
  p_listing_id uuid
)
returns int
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_count int;
  v_listing record;
begin
  select id, category_id, price, geo_entity_id, geo_point, status
  into v_listing
  from listing
  where id = p_listing_id
    and status = 'active'
    and moderation_status = 'approved'
    and deleted_at is null
    and (expires_at is null or expires_at > now());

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

grant execute on function match_saved_searches_for_listing(uuid) to authenticated;

notify pgrst, 'reload schema';
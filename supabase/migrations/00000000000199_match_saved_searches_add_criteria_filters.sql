-- NF-09: match_saved_searches_for_listing — add missing criteria filters
--
-- The RPC previously only checked category_id, min_price, max_price,
-- geo_entity_id, and radius_km. It ignored subcategory_id, seller_type,
-- condition, listing_type, and attributes from the saved search criteria.
-- This caused saved search notifications to fire for listings that don't
-- match the user's full filter set.
--
-- This migration adds the missing filters, matching the same logic used
-- in the search_listings RPC.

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
  select
    l.id,
    l.category_id,
    l.price,
    l.geo_entity_id,
    l.geo_point,
    l.status,
    l.condition,
    l.attributes,
    p.account_type as seller_type,
    c.listing_type as category_listing_type
  into v_listing
  from listing l
  join profile p on p.id = l.seller_profile_id
  join category c on c.id = l.category_id
  where l.id = p_listing_id
    and l.status = 'active'
    and l.moderation_status = 'approved'
    and l.deleted_at is null
    and (l.expires_at is null or l.expires_at > now());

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
    -- category_id
    and (
      (ss.search_criteria->>'category_id') is null
      or ss.search_criteria->>'category_id' = v_listing.category_id::text
    )
    -- subcategory_id (NF-09: was missing)
    and (
      (ss.search_criteria->>'subcategory_id') is null
      or v_listing.category_id = (ss.search_criteria->>'subcategory_id')::uuid
    )
    -- min_price
    and (
      (ss.search_criteria->>'min_price') is null
      or v_listing.price >= (ss.search_criteria->>'min_price')::numeric
    )
    -- max_price
    and (
      (ss.search_criteria->>'max_price') is null
      or v_listing.price <= (ss.search_criteria->>'max_price')::numeric
    )
    -- geo_entity_id (with descendant check)
    and (
      (ss.search_criteria->>'geo_entity_id') is null
      or v_listing.geo_entity_id = (ss.search_criteria->>'geo_entity_id')::uuid
      or geo_entity_is_descendant_of(v_listing.geo_entity_id, (ss.search_criteria->>'geo_entity_id')::uuid)
    )
    -- radius_km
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
    -- condition (NF-09: was missing)
    and (
      (ss.search_criteria->>'condition') is null
      or v_listing.condition = (ss.search_criteria->>'condition')::listing_condition_enum
    )
    -- seller_type (NF-09: was missing — matches profile.account_type)
    and (
      (ss.search_criteria->>'seller_type') is null
      or v_listing.seller_type = (ss.search_criteria->>'seller_type')::account_type_enum
    )
    -- listing_type (NF-09: was missing — matches category.listing_type)
    and (
      (ss.search_criteria->>'listing_type') is null
      or v_listing.category_listing_type = (ss.search_criteria->>'listing_type')
    )
    -- attributes (NF-09: was missing — JSONB containment check)
    and (
      (ss.search_criteria->'attributes') is null
      or (ss.search_criteria->'attributes') = '{}'::jsonb
      or v_listing.attributes @> (ss.search_criteria->'attributes')::jsonb
    )
  on conflict (saved_search_id, listing_id) do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function match_saved_searches_for_listing(uuid) to authenticated;

notify pgrst, 'reload schema';
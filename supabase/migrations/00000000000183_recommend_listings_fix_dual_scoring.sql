-- Migration 183: Fix recommend_listings dual-scoring bug (R-6) + soft-delete filter + image source
--
-- Problem: The RPC ordered candidates by hardcoded weights (0.3/0.2/0.1/0.1/0.05) and
-- limited to p_limit/p_offset BEFORE the service could apply the authoritative DB-configured
-- weights (which include geographic_relevance=25). Geographic-heavy candidates were discarded.
--
-- Fix: The RPC now returns a neutrally-ordered bounded candidate pool (created_at desc, max 200).
-- The service (recommendation.service.ts) is the sole scoring/sorting/slicing authority.
--
-- Also fixes:
--   - Adds l.deleted_at IS NULL (SECURITY DEFINER soft-delete safety)
--   - Switches primary_image_url from listing_image (empty/unused) to entity_media (source of truth)
--   - Adds explicit search_path hardening

create or replace function recommend_listings(
  p_category_id uuid default null,
  p_subcategory_id uuid default null,
  p_attributes jsonb default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_location_id uuid default null,
  p_radius_km numeric default null,
  p_origin geography default null,
  p_buyer_profile_id uuid default null,
  p_exclude_listing_ids uuid[] default null,
  p_limit int default 50,
  p_offset int default 0
) returns json
language plpgsql
stable
set search_path = public, extensions, pg_catalog
as $$
declare
  v_results json;
begin
  with candidates as (
    select
      l.id,
      l.slug,
      l.title,
      l.price,
      l.price_unit,
      l.condition,
      l.is_featured,
      l.created_at,
      l.category_id,
      l.seller_profile_id,
      l.geo_point,
      l.geo_entity_id,
      l.attributes,
      c.name as category_name,
      c.slug as category_slug,
      c.parent_id as category_parent_id,
      p.account_type as seller_type,
      p.verification_status as seller_verification,
      ge.name as geo_entity_name,
      (
        select em.public_url
        from entity_media em
        where em.entity_id = l.id
          and em.entity_type = 'listing'
          and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc
        limit 1
      ) as primary_image_url,
      case
        when p_category_id is null then 0.5
        when l.category_id = p_subcategory_id then 1.0
        when l.category_id = p_category_id then 1.0
        when c.parent_id = p_category_id then 0.5
        else 0.0
      end as category_match_score,
      case
        when p_origin is null or l.geo_point is null then null
        else st_distance(l.geo_point, p_origin) / 1000.0
      end as geographic_distance_km,
      case
        when p_attributes is null or l.attributes is null then 0.5
        when l.attributes @> p_attributes then 1.0
        else
          (select count(*) from jsonb_object_keys(p_attributes) k
           where l.attributes ? k and (l.attributes ->> k) = (p_attributes ->> k))
          ::numeric / greatest(jsonb_array_length(
            (select jsonb_agg(k) from jsonb_object_keys(p_attributes) k)
          ), 1)
      end as attribute_compat_score,
      case
        when p_min_price is null and p_max_price is null then 0.5
        when p_max_price is not null and l.price > p_max_price then
          greatest(0.0, 1.0 - (l.price - p_max_price) / greatest(p_max_price, 1))
        when p_min_price is not null and l.price < p_min_price then
          greatest(0.0, 1.0 - (p_min_price - l.price) / greatest(p_min_price, 1))
        else 1.0
      end as price_compat_score,
      exp(-extract(epoch from (now() - l.created_at)) / 1210000.0) as freshness_score,
      case
        when p.verification_status = 'verified' then 0.8
        when p.verification_status = 'pending' then 0.4
        else 0.2
      end as seller_reliability_score
    from listing l
    inner join profile p on p.id = l.seller_profile_id
    left join category c on c.id = l.category_id
    left join geographical_entity ge on ge.id = l.geo_entity_id
    where l.status = 'active'
      and l.moderation_status = 'approved'
      and l.deleted_at is null
      and (l.expires_at is null or l.expires_at > now())
      and (p_category_id is null or l.category_id = p_category_id or c.parent_id = p_category_id)
      and (p_subcategory_id is null or l.category_id = p_subcategory_id)
      and (p_attributes is null or l.attributes @> p_attributes)
      and (p_min_price is null or l.price >= p_min_price)
      and (p_max_price is null or l.price <= p_max_price)
      and (p_radius_km is null or p_origin is null or l.geo_point is null
           or st_dwithin(l.geo_point, p_origin, p_radius_km * 1000))
      and (p_location_id is null or l.geo_entity_id = p_location_id)
      and (p_exclude_listing_ids is null or not (l.id = any(p_exclude_listing_ids)))
    order by l.created_at desc
    limit least(p_limit + p_offset, 200)
  )
  select json_build_object(
    'results', coalesce((
      select json_agg(
        json_build_object(
          'id', c.id,
          'slug', c.slug,
          'title', c.title,
          'price', c.price,
          'price_unit', c.price_unit,
          'condition', c.condition,
          'is_featured', c.is_featured,
          'created_at', c.created_at,
          'category_id', c.category_id,
          'category_name', c.category_name,
          'category_slug', c.category_slug,
          'seller_profile_id', c.seller_profile_id,
          'seller_type', c.seller_type,
          'primary_image_url', c.primary_image_url,
          'geo_entity_name', c.geo_entity_name,
          'signals', json_build_object(
            'category_match_score', c.category_match_score,
            'geographic_distance_km', c.geographic_distance_km,
            'attribute_compat_score', c.attribute_compat_score,
            'price_compat_score', c.price_compat_score,
            'freshness_score', c.freshness_score,
            'seller_reliability_score', c.seller_reliability_score
          )
        )
      )
      from candidates c
    ), '[]'::json),
    'total', coalesce((select count(*) from candidates), 0)
  ) into v_results;

  return v_results;
end;
$$;

notify pgrst, 'reload schema';
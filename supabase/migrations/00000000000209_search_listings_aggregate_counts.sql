-- Migration 209: Add comment_count, favorite_count, dislike_count to search_listings RPC.
--
-- Enables Facebook-post-style cards to render interaction counts next to their
-- icons (Heart = favorite_count, MessageCircle = comment_count, ThumbsDown =
-- dislike_count) without a second query per card (no N+1).
--
-- Counts are correlated subqueries evaluated inside the single RPC SELECT.
-- Reuses existing tables: listing_comment (migration 188), favorite
-- (migration 12), listing_reaction (migration 189). No new table, no new RLS
-- (existing RLS on each source table remains authoritative).
--
-- Spec §8.4.1 / §8.5.1 / §8.10.2. Additive only — same 17 params as 207.

drop function if exists search_listings(
  text, uuid, uuid, uuid, text, numeric, numeric, text, text, text, int, int,
  jsonb, numeric, geography, jsonb, text
);

create or replace function search_listings(
  p_query text default null,
  p_category_id uuid default null,
  p_subcategory_id uuid default null,
  p_county uuid default null,
  p_locality text default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_seller_type text default null,
  p_condition text default null,
  p_sort text default 'recent',
  p_page int default 1,
  p_page_size int default 20,
  p_attributes jsonb default null,
  p_radius_km numeric default null,
  p_origin geography default null,
  p_preferences jsonb default null,
  p_listing_type text default null
) returns json
language plpgsql
stable
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_offset int := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(1, p_page_size)));
  v_page_size int := least(50, greatest(1, p_page_size));
  v_query text := coalesce(p_query, '');
  v_tsquery tsquery := websearch_to_tsquery('english', v_query);
  v_total int;
  v_results json;
  v_locality text;
  v_has_price_filter boolean := (p_min_price is not null or p_max_price is not null);
begin
  v_locality := regexp_replace(coalesce(p_locality, ''), '([%_\\])', '\\\1', 'g');

  select count(*) into v_total
  from listing l
  join profile p on p.id = l.seller_profile_id
  left join category c on c.id = l.category_id
  where l.status = 'active'
    and l.moderation_status = 'approved'
    and l.deleted_at is null
    and (l.expires_at is null or l.expires_at > now())
    and (
      p_category_id is null
      or l.category_id = p_category_id
      or l.category_id in (select id from category where parent_id = p_category_id)
    )
    and (p_subcategory_id is null or l.category_id = p_subcategory_id)
    and (p_county is null or l.location_id = p_county)
    and (v_locality = '' or l.description ilike '%' || v_locality || '%' escape '\')
    and (p_min_price is null or l.price >= p_min_price)
    and (p_max_price is null or l.price <= p_max_price)
    and (not v_has_price_filter or l.price_type = 'fixed')
    and (p_seller_type is null or p.account_type = p_seller_type::account_type_enum)
    and (p_condition is null or l.condition = p_condition::listing_condition_enum)
    and (p_attributes is null or l.attributes @> p_attributes)
    and (p_listing_type is null or c.listing_type = p_listing_type)
    and (
      p_radius_km is null
      or p_origin is null
      or l.geo_point is null
      or st_dwithin(l.geo_point, p_origin, p_radius_km * 1000)
    )
    and (
      v_tsquery = ''::tsquery
      or l.search_vector @@ v_tsquery
      or similarity(l.title, v_query) > 0.1
      or (l.custom_category is not null and similarity(l.custom_category, v_query) > 0.1)
    );

  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_results
  from (
    select
      l.id,
      l.slug,
      l.title,
      l.description,
      l.price,
      l.price_unit,
      l.price_type,
      l.custom_category,
      coalesce(l.custom_category, c.name) as display_category_name,
      l.condition::text as condition,
      l.is_featured,
      l.created_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      co.name as county_name,
      p.id as seller_profile_id,
      p.account_type as seller_type,
      coalesce(bp.business_name, p.full_name) as seller_name,
      p.profile_image_url as seller_avatar_url,
      (
        select em.public_url
        from entity_media em
        where em.entity_id = l.id
          and em.entity_type = 'listing'
          and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc
        limit 1
      ) as primary_image_url,
      (
        select coalesce(json_agg(sub.url), '[]'::json)
        from (
          select em.public_url as url
          from entity_media em
          where em.entity_id = l.id
            and em.entity_type = 'listing'
            and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc
          limit 4
        ) sub
      ) as images,
      (
        select count(*)::int
        from listing_comment lc
        where lc.listing_id = l.id
          and lc.target_category = 'listing'
          and lc.status = 'visible'
          and lc.deleted_at is null
      ) as comment_count,
      (
        select count(*)::int
        from favorite f
        where f.listing_id = l.id
      ) as favorite_count,
      (
        select count(*)::int
        from listing_reaction lr
        where lr.listing_id = l.id
          and lr.target_category = 'listing'
          and lr.reaction = 'dislike'
      ) as dislike_count,
      (
        ts_rank(l.search_vector, v_tsquery)
        + case
          when p_preferences is not null
            and p_preferences ? 'preferred_county'
            and l.location_id = (p_preferences->>'preferred_county')::uuid
          then 0.1 else 0
        end
      ) as relevance_score
    from listing l
    join profile p on p.id = l.seller_profile_id
    left join category c on c.id = l.category_id
    left join county co on co.id = l.location_id
    left join business_profile bp on bp.profile_id = p.id
    where l.status = 'active'
      and l.moderation_status = 'approved'
      and l.deleted_at is null
      and (l.expires_at is null or l.expires_at > now())
      and (
        p_category_id is null
        or l.category_id = p_category_id
        or l.category_id in (select id from category where parent_id = p_category_id)
      )
      and (p_subcategory_id is null or l.category_id = p_subcategory_id)
      and (p_county is null or l.location_id = p_county)
      and (v_locality = '' or l.description ilike '%' || v_locality || '%' escape '\')
      and (p_min_price is null or l.price >= p_min_price)
      and (p_max_price is null or l.price <= p_max_price)
      and (not v_has_price_filter or l.price_type = 'fixed')
      and (p_seller_type is null or p.account_type = p_seller_type::account_type_enum)
      and (p_condition is null or l.condition = p_condition::listing_condition_enum)
      and (p_attributes is null or l.attributes @> p_attributes)
      and (p_listing_type is null or c.listing_type = p_listing_type)
      and (
        p_radius_km is null
        or p_origin is null
        or l.geo_point is null
        or st_dwithin(l.geo_point, p_origin, p_radius_km * 1000)
      )
      and (
        v_tsquery = ''::tsquery
        or l.search_vector @@ v_tsquery
        or similarity(l.title, v_query) > 0.1
        or (l.custom_category is not null and similarity(l.custom_category, v_query) > 0.1)
      )
    order by
      case when p_sort = 'price_low' then (l.price_type = 'quote')::int end asc,
      case when p_sort = 'price_low' then l.price end asc,
      case when p_sort = 'price_high' then (l.price_type = 'quote')::int end desc,
      case when p_sort = 'price_high' then l.price end desc,
      case when p_sort = 'recent' then l.created_at end desc,
      case when p_sort = 'relevant' then ts_rank(l.search_vector, v_tsquery) end desc,
      case when p_sort = 'featured' then (l.is_featured)::int end desc,
      case when p_sort = 'relevant' then (l.is_featured)::int end desc,
      l.created_at desc
    limit v_page_size offset v_offset
  ) t;

  return json_build_object('results', v_results, 'total', v_total);
end;
$$;

grant execute on function search_listings(
  text, uuid, uuid, uuid, text, numeric, numeric, text, text, text, int, int,
  jsonb, numeric, geography, jsonb, text
) to anon, authenticated;

notify pgrst, 'reload schema';
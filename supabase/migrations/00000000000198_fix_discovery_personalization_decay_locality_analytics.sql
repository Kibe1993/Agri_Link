-- Migration 198: Fix multiple RPC issues
--
-- D-01: Restore personalization in get_discovery_feed (saved_search_match,
--       category_affinity, nearby) while keeping the entity_media primary_image_url
--       fix from migration 196 and the cross_market service offerings.
-- D-03: Add SECURITY DEFINER + search_path to apply_behavioural_decay.
-- D-05: Fix search_listings locality filter — was using ilike on description,
--       now filters by geographical_entity name.
-- W-16: Add get_recommendation_analytics RPC for SQL-side aggregation.
-- ============================================================================

-- ============================================================================
-- D-01: Restore personalized get_discovery_feed
-- ============================================================================

drop function if exists get_discovery_feed(uuid, int, int, int);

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
  v_has_history boolean;
  v_listings json;
  v_cross_market json;
begin
  -- Check if buyer has any behavioural history or saved searches
  select exists(
    select 1 from behavioural_event where buyer_profile_id = p_buyer_profile_id
    union
    select 1 from saved_search
      where buyer_profile_id = p_buyer_profile_id and is_paused = false
  ) into v_has_history;

  if v_has_history then
    -- Personalized feed: saved-search matches + category affinities + nearby + recent fallback
    select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_listings
    from (
      -- Source 1: saved-search matches (highest priority)
      select
        l.id, l.slug, l.title, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name,
        'saved_search_match'::text as source,
        coalesce(ssm.relevance_score, 0.5) as relevance_score,
        coalesce(ssm.explanation, 'Matches your saved search') as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url
      from saved_search_match ssm
      join listing l on l.id = ssm.listing_id and l.status = 'active'
        and l.moderation_status = 'approved' and l.deleted_at is null
        and (l.expires_at is null or l.expires_at > now())
      join saved_search ss on ss.id = ssm.saved_search_id and ss.buyer_profile_id = p_buyer_profile_id
      join profile p on p.id = l.seller_profile_id
      left join category c on c.id = l.category_id
      where ssm.notification_sent = false or ssm.created_at > now() - interval '7 days'

      union all

      -- Source 2: recent listings in buyer's category affinities
      select
        l.id, l.slug, l.title, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name,
        'category_affinity'::text as source,
        0.4::numeric as relevance_score,
        'Recently listed in a category you have shown interest in' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url
      from listing l
      join profile p on p.id = l.seller_profile_id
      join category c on c.id = l.category_id
      where l.status = 'active' and l.moderation_status = 'approved' and l.deleted_at is null
        and (l.expires_at is null or l.expires_at > now())
        and l.created_at > now() - (v_freshness || ' days')::interval
        and c.id in (
          select distinct (event_context->>'category_id')::uuid
          from behavioural_event
          where buyer_profile_id = p_buyer_profile_id
            and event_context ? 'category_id'
            and event_type in ('listing_viewed', 'listing_saved', 'search_executed')
        )
        and l.id not in (
          select ssm2.listing_id from saved_search_match ssm2
          join saved_search ss2 on ss2.id = ssm2.saved_search_id and ss2.buyer_profile_id = p_buyer_profile_id
        )

      union all

      -- Source 3: nearby listings (buyer has geo_entity_id)
      select
        l.id, l.slug, l.title, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name,
        'nearby'::text as source,
        0.3::numeric as relevance_score,
        'Near your location' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url
      from listing l
      join profile p on p.id = l.seller_profile_id
      join category c on c.id = l.category_id
      join profile bp on bp.id = p_buyer_profile_id and bp.geo_entity_id is not null
      where l.status = 'active' and l.moderation_status = 'approved' and l.deleted_at is null
        and (l.expires_at is null or l.expires_at > now())
        and l.geo_entity_id is not null
        and l.geo_entity_id = bp.geo_entity_id
        and l.created_at > now() - (v_freshness || ' days')::interval
        and l.id not in (
          select ssm3.listing_id from saved_search_match ssm3
          join saved_search ss3 on ss3.id = ssm3.saved_search_id and ss3.buyer_profile_id = p_buyer_profile_id
        )

      union all

      -- Source 4: recent listings fallback (fill remaining slots)
      select
        l.id, l.slug, l.title, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name,
        'recent'::text as source,
        0.1::numeric as relevance_score,
        'Recently listed on Agrilink' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url
      from listing l
      join profile p on p.id = l.seller_profile_id
      left join category c on c.id = l.category_id
      where l.status = 'active' and l.moderation_status = 'approved' and l.deleted_at is null
        and (l.expires_at is null or l.expires_at > now())
        and l.created_at > now() - (v_freshness || ' days')::interval
      order by l.created_at desc
      limit v_limit
    ) t
    limit v_limit offset v_offset;
  else
    -- New user fallback: recent listings across all categories
    select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_listings
    from (
      select
        l.id, l.slug, l.title, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name,
        'recent'::text as source,
        0.1::numeric as relevance_score,
        'Recently listed on Agrilink' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url
      from listing l
      join profile p on p.id = l.seller_profile_id
      left join category c on c.id = l.category_id
      where l.status = 'active' and l.moderation_status = 'approved' and l.deleted_at is null
        and (l.expires_at is null or l.expires_at > now())
        and l.created_at > now() - (v_freshness || ' days')::interval
      order by l.created_at desc
      limit v_limit offset v_offset
    ) t;
  end if;

  -- Cross-market service offerings (same for all users)
  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_cross_market
  from (
    select
      s.id, s.slug, s.title, s.price, null::text as price_unit,
      false as is_featured, s.created_at,
      c.id as category_id, c.name as category_name, c.slug as category_slug,
      'professional_service'::text as offering_family,
      s.provider_profile_id as seller_profile_id, null::text as seller_name,
      'related_category'::text as source,
      0.2::numeric as relevance_score,
      'Cross-market service' as explanation,
      (
        select em.public_url from entity_media em
        where em.entity_id = s.id and em.entity_type = 'service_offering' and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc limit 1
      ) as primary_image_url
    from service_offering s
    left join category c on c.id = s.category_id
    where s.status = 'active' and s.moderation_status = 'approved'
      and s.created_at > now() - (v_freshness || ' days')::interval
    order by s.created_at desc
    limit v_limit
  ) t;

  return json_build_object(
    'listings', v_listings,
    'cross_market', v_cross_market,
    'has_history', v_has_history
  );
end;
$$;

grant execute on function get_discovery_feed(uuid, int, int, int) to authenticated;

-- ============================================================================
-- D-03: Add SECURITY DEFINER + search_path to apply_behavioural_decay
-- ============================================================================

create or replace function apply_behavioural_decay(
  p_half_life_days int default 30,
  p_retention_days int default 180
) returns int
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_updated int;
  v_purged int;
begin
  -- Decay inferred events (is_explicit = false)
  update behavioural_event
  set decayed_weight = power(0.5, extract(epoch from (now() - created_at)) / (p_half_life_days * 86400.0))
  where is_explicit = false
    and created_at > now() - (p_retention_days || ' days')::interval;

  get diagnostics v_updated = row_count;

  -- Explicit events keep decayed_weight = 1.0 (no decay)
  update behavioural_event
  set decayed_weight = 1.0
  where is_explicit = true;

  -- Purge events older than retention period
  delete from behavioural_event
  where created_at < now() - (p_retention_days || ' days')::interval;

  get diagnostics v_purged = row_count;

  return v_updated + v_purged;
end;
$$;

-- ============================================================================
-- D-05: Fix search_listings locality filter
-- Was: l.description ilike '%' || v_locality || '%'  (searches description text)
-- Now: filters by geographical_entity name matching the locality text
-- ============================================================================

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
    and (
      v_locality = ''
      or exists (
        select 1 from geographical_entity ge
        where ge.id = l.geo_entity_id and ge.name ilike '%' || v_locality || '%' escape '\'
      )
    )
    and (p_min_price is null or l.price >= p_min_price)
    and (p_max_price is null or l.price <= p_max_price)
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
    );

  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_results
  from (
    select
      l.id, l.slug, l.title, l.price, l.price_unit,
      l.condition::text as condition, l.is_featured, l.created_at,
      c.id as category_id, c.name as category_name, c.slug as category_slug,
      co.name as county_name,
      p.id as seller_profile_id, p.account_type as seller_type,
      (
        select em.public_url from entity_media em
        where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc limit 1
      ) as primary_image_url,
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
      and (
        v_locality = ''
        or exists (
          select 1 from geographical_entity ge
          where ge.id = l.geo_entity_id and ge.name ilike '%' || v_locality || '%' escape '\'
        )
      )
      and (p_min_price is null or l.price >= p_min_price)
      and (p_max_price is null or l.price <= p_max_price)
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
      )
    order by
      case when p_sort = 'price_low' then l.price end asc,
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

-- ============================================================================
-- W-16: get_recommendation_analytics RPC for SQL-side aggregation
-- Replaces in-memory aggregation that loaded all rows into the application
-- ============================================================================

create or replace function get_recommendation_analytics()
returns json
language plpgsql
stable
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_total int;
  v_dismissed int;
  v_useful int;
  v_not_relevant int;
  v_avg_relevance numeric;
  v_top_categories json;
begin
  select count(*) into v_total from recommendation;

  select
    count(*) filter (where feedback_type = 'dismissed'),
    count(*) filter (where feedback_type = 'useful'),
    count(*) filter (where feedback_type = 'not_relevant')
  into v_dismissed, v_useful, v_not_relevant
  from recommendation_feedback;

  select coalesce(avg(relevance_score), 0) into v_avg_relevance
  from recommendation
  where relevance_score is not null;

  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_top_categories
  from (
    select
      c.id as category_id,
      c.name as category_name,
      count(*) as count
    from recommendation r
    join listing l on l.id = r.listing_id
    left join category c on c.id = l.category_id
    where c.id is not null
    group by c.id, c.name
    order by count(*) desc
    limit 10
  ) t;

  return json_build_object(
    'total_recommendations', v_total,
    'dismissed_count', v_dismissed,
    'useful_count', v_useful,
    'not_relevant_count', v_not_relevant,
    'average_relevance_score', v_avg_relevance,
    'top_categories', v_top_categories
  );
end;
$$;

grant execute on function get_recommendation_analytics() to authenticated;

notify pgrst, 'reload schema';
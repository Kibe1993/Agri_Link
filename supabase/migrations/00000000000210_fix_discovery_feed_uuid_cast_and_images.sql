-- Migration 210: Fix get_discovery_feed RPC — safe UUID cast + images array
--
-- Root cause: The category_affinity subquery casts (event_context->>'category_id')::uuid
-- without validating the value is a UUID. If any behavioural_event.event_context
-- contains a category_id that is not a valid UUID (slug, empty string, null text),
-- the entire RPC crashes with "invalid input syntax for type uuid" → HTTP 500.
--
-- Fix 1: Add a regex filter before the cast so only valid UUID strings are cast.
-- Fix 2: Add `images` JSON array (up to 4 URLs from entity_media) to each
--         subquery, matching search_listings RPC output. This lets discovery-feed
--         cards render a swipeable carousel instead of a single primary_image_url.
-- Fix 3: Add `description` field for card rendering.
--
-- Spec: additive only — same 4 params as migration 198. No new tables, no RLS changes.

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
        l.id, l.slug, l.title, l.description, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name, p.profile_image_url as seller_avatar_url,
        'saved_search_match'::text as source,
        coalesce(ssm.relevance_score, 0.5) as relevance_score,
        coalesce(ssm.explanation, 'Matches your saved search') as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url,
        (
          select coalesce(json_agg(sub.url), '[]'::json)
          from (
            select em.public_url as url
            from entity_media em
            where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
            order by em.is_primary desc, em.display_order asc limit 4
          ) sub
        ) as images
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
        l.id, l.slug, l.title, l.description, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name, p.profile_image_url as seller_avatar_url,
        'category_affinity'::text as source,
        0.4::numeric as relevance_score,
        'Recently listed in a category you have shown interest in' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url,
        (
          select coalesce(json_agg(sub.url), '[]'::json)
          from (
            select em.public_url as url
            from entity_media em
            where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
            order by em.is_primary desc, em.display_order asc limit 4
          ) sub
        ) as images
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
            and (event_context->>'category_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and event_type in ('listing_viewed', 'listing_saved', 'search_executed')
        )
        and l.id not in (
          select ssm2.listing_id from saved_search_match ssm2
          join saved_search ss2 on ss2.id = ssm2.saved_search_id and ss2.buyer_profile_id = p_buyer_profile_id
        )

      union all

      -- Source 3: nearby listings (buyer has geo_entity_id)
      select
        l.id, l.slug, l.title, l.description, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name, p.profile_image_url as seller_avatar_url,
        'nearby'::text as source,
        0.3::numeric as relevance_score,
        'Near your location' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url,
        (
          select coalesce(json_agg(sub.url), '[]'::json)
          from (
            select em.public_url as url
            from entity_media em
            where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
            order by em.is_primary desc, em.display_order asc limit 4
          ) sub
        ) as images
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
        l.id, l.slug, l.title, l.description, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name, p.profile_image_url as seller_avatar_url,
        'recent'::text as source,
        0.1::numeric as relevance_score,
        'Recently listed on Agrilink' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url,
        (
          select coalesce(json_agg(sub.url), '[]'::json)
          from (
            select em.public_url as url
            from entity_media em
            where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
            order by em.is_primary desc, em.display_order asc limit 4
          ) sub
        ) as images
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
        l.id, l.slug, l.title, l.description, l.price, l.price_unit, l.is_featured, l.created_at,
        c.id as category_id, c.name as category_name, c.slug as category_slug,
        'physical_product'::text as offering_family,
        p.id as seller_profile_id, p.full_name as seller_name, p.profile_image_url as seller_avatar_url,
        'recent'::text as source,
        0.1::numeric as relevance_score,
        'Recently listed on Agrilink' as explanation,
        (
          select em.public_url from entity_media em
          where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 1
        ) as primary_image_url,
        (
          select coalesce(json_agg(sub.url), '[]'::json)
          from (
            select em.public_url as url
            from entity_media em
            where em.entity_id = l.id and em.entity_type = 'listing' and em.media_type = 'image'
            order by em.is_primary desc, em.display_order asc limit 4
          ) sub
        ) as images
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
      s.id, s.slug, s.title, s.description, s.price, null::text as price_unit,
      false as is_featured, s.created_at,
      c.id as category_id, c.name as category_name, c.slug as category_slug,
      'professional_service'::text as offering_family,
      s.provider_profile_id as seller_profile_id, null::text as seller_name, null::text as seller_avatar_url,
      'related_category'::text as source,
      0.2::numeric as relevance_score,
      'Cross-market service' as explanation,
      (
        select em.public_url from entity_media em
        where em.entity_id = s.id and em.entity_type = 'service_offering' and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc limit 1
      ) as primary_image_url,
      (
        select coalesce(json_agg(sub.url), '[]'::json)
        from (
          select em.public_url as url
          from entity_media em
          where em.entity_id = s.id and em.entity_type = 'service_offering' and em.media_type = 'image'
          order by em.is_primary desc, em.display_order asc limit 4
        ) sub
      ) as images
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

notify pgrst, 'reload schema';
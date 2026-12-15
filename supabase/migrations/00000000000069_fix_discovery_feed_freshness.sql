-- R2: Wire DISCOVERY_FEED_FRESHNESS_DAYS env var into get_discovery_feed RPC (loophole L5)
-- Migration 00000000000065 hardcoded three freshness intervals:
--   interval '30 days' (line 75), interval '14 days' (lines 107, 133).
-- The service read env.DISCOVERY_FEED_FRESHNESS_DAYS into a dead `_` binding.
--
-- This migration replaces the 3-param get_discovery_feed with a 4-param version
-- adding p_freshness_days int default 30. DROP+CREATE is used instead of overloading
-- to avoid PostgREST named-argument ambiguity (a 3-named-arg call could match both
-- signatures when all params have defaults). Backward compatibility is preserved:
-- callers omitting p_freshness_days get the default 30-day window.
-- The interval '7 days' (notification-recency window, line 57) is preserved unchanged.
--
-- Spec: §5.2 (Discovery Feed Freshness Configuration)

drop function if exists get_discovery_feed(uuid, int, int);

create or replace function get_discovery_feed(
  p_buyer_profile_id uuid,
  p_limit int default 20,
  p_offset int default 0,
  p_freshness_days int default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
  v_has_history boolean;
  v_freshness interval;
begin
  v_freshness := make_interval(days => p_freshness_days);

  -- Check if buyer has any behavioural history or saved searches
  select exists(
    select 1 from behavioural_event where buyer_profile_id = p_buyer_profile_id
    union
    select 1 from saved_search where buyer_profile_id = p_buyer_profile_id and is_paused = false
  ) into v_has_history;

  if v_has_history then
    -- Personalized feed: saved-search matches + category affinities + nearby + related
    select coalesce(jsonb_agg(jsonb_build_object(
      'listing_id', t.listing_id,
      'source', t.source,
      'relevance_score', t.relevance_score,
      'explanation', t.explanation,
      'title', t.title,
      'slug', t.slug,
      'price', t.price,
      'price_unit', t.price_unit,
      'primary_image_url', t.primary_image_url,
      'category_name', t.category_name,
      'category_slug', t.category_slug,
      'created_at', t.created_at
    ) order by t.rank_order, t.relevance_score desc), '[]'::jsonb) into v_result
    from (
      -- Source 1: saved-search matches (highest priority)
      select
        ssm.listing_id,
        'saved_search_match' as source,
        coalesce(ssm.relevance_score, 0.5) as relevance_score,
        coalesce(ssm.explanation, 'Matches your saved search') as explanation,
        l.title, l.slug, l.price, l.price_unit,
        (select li.image_url from listing_image li where li.listing_id = l.id and li.is_primary = true limit 1) as primary_image_url,
        c.name as category_name, c.slug as category_slug,
        l.created_at,
        1 as rank_order
      from saved_search_match ssm
      join listing l on l.id = ssm.listing_id and l.status = 'active'
      join saved_search ss on ss.id = ssm.saved_search_id and ss.buyer_profile_id = p_buyer_profile_id
      left join category c on c.id = l.category_id
      where ssm.notification_sent = false or ssm.created_at > now() - interval '7 days'

      union all

      -- Source 2: recent listings in buyer's category affinities
      select
        l.id as listing_id,
        'category_affinity' as source,
        0.4::numeric as relevance_score,
        'Recently listed in a category you have shown interest in' as explanation,
        l.title, l.slug, l.price, l.price_unit,
        (select li.image_url from listing_image li where li.listing_id = l.id and li.is_primary = true limit 1) as primary_image_url,
        c.name as category_name, c.slug as category_slug,
        l.created_at,
        2 as rank_order
      from listing l
      join category c on c.id = l.category_id
      where l.status = 'active'
        and l.created_at > now() - v_freshness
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
        l.id as listing_id,
        'nearby' as source,
        0.3::numeric as relevance_score,
        'Near your location' as explanation,
        l.title, l.slug, l.price, l.price_unit,
        (select li.image_url from listing_image li where li.listing_id = l.id and li.is_primary = true limit 1) as primary_image_url,
        c.name as category_name, c.slug as category_slug,
        l.created_at,
        3 as rank_order
      from listing l
      join category c on c.id = l.category_id
      join profile p on p.id = p_buyer_profile_id and p.geo_entity_id is not null
      where l.status = 'active'
        and l.geo_entity_id is not null
        and l.geo_entity_id = p.geo_entity_id
        and l.created_at > now() - v_freshness
        and l.id not in (
          select ssm3.listing_id from saved_search_match ssm3
          join saved_search ss3 on ss3.id = ssm3.saved_search_id and ss3.buyer_profile_id = p_buyer_profile_id
        )
    ) t
    limit p_limit offset p_offset;
  else
    -- New user fallback: recent listings across popular categories
    select coalesce(jsonb_agg(jsonb_build_object(
      'listing_id', l.id,
      'source', 'recent',
      'relevance_score', 0.1::numeric,
      'explanation', 'Recently listed on Agrilink',
      'title', l.title,
      'slug', l.slug,
      'price', l.price,
      'price_unit', l.price_unit,
      'primary_image_url', (select li.image_url from listing_image li where li.listing_id = l.id and li.is_primary = true limit 1),
      'category_name', c.name,
      'category_slug', c.slug,
      'created_at', l.created_at
    ) order by l.created_at desc), '[]'::jsonb) into v_result
    from listing l
    join category c on c.id = l.category_id
    where l.status = 'active'
      and l.created_at > now() - v_freshness
    limit p_limit offset p_offset;
  end if;

  return jsonb_build_object('items', v_result, 'has_history', v_has_history);
end;
$$;

-- Grant on the new 4-param signature (replaces the prior 3-param grant)
grant execute on function get_discovery_feed(uuid, int, int, int) to authenticated;
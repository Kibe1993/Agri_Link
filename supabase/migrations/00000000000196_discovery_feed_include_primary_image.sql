-- Migration 196: Add primary_image_url to get_discovery_feed RPC
--
-- The migration-184 get_discovery_feed RPC returns listing rows without
-- primary_image_url, so every discovery-feed item on the mobile client shows
-- a placeholder letter instead of the actual listing image.
--
-- Fix: add a subquery to entity_media (the source of truth for listing images
-- since migration 181) to fetch the primary image URL for each listing.
-- Also add it to the cross_market (service_offering) query for consistency.
--
-- Safe to apply: the function is SECURITY DEFINER and the entity_media table
-- has a public SELECT policy (migration 134) that filters by parent-state, so
-- only media for active/approved listings is visible.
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
      p.full_name as seller_name,
      (
        select em.public_url
        from entity_media em
        where em.entity_id = l.id
          and em.entity_type = 'listing'
          and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc
        limit 1
      ) as primary_image_url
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
      null::text as seller_name,
      (
        select em.public_url
        from entity_media em
        where em.entity_id = s.id
          and em.entity_type = 'service_offering'
          and em.media_type = 'image'
        order by em.is_primary desc, em.display_order asc
        limit 1
      ) as primary_image_url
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
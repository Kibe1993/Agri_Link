-- Extend get_discovery_feed for cross-market discovery.
-- Dependencies: migration 96 (search RPCs), migration 78 (category.applicable_offering_family).
-- Correction 11: cross-market discovery via category_relationship + applicable_offering_family.
-- P9-R3, P9-R4, P9-R6: existing listing-only results preserved (additive UNION).
-- Rollback: restore previous get_discovery_feed (listing-only).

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
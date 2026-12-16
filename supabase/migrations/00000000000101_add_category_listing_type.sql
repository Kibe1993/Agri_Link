-- Migration 101: Add listing_type column to category table
-- Distinguishes produce (farm output) from products (farm inputs/equipment)
-- Values: 'produce' (default), 'products', 'services', 'finance'

alter table category
  add column if not exists listing_type text not null default 'produce';

-- Tag products categories: equipment-machinery + agricultural-inputs and their subcategories
update category set listing_type = 'products'
where slug in ('equipment-machinery', 'agricultural-inputs')
   or parent_id in (select id from category where slug in ('equipment-machinery', 'agricultural-inputs'));

-- Tag services categories: agricultural-services + professional-services and their subcategories
update category set listing_type = 'services'
where slug in ('agricultural-services', 'professional-services')
   or parent_id in (select id from category where slug in ('agricultural-services', 'professional-services'));

-- Tag finance categories: institutional-products and its subcategories
update category set listing_type = 'finance'
where slug = 'institutional-products'
   or parent_id in (select id from category where slug = 'institutional-products');

-- =============================================================================
-- Update search_listings RPC to accept p_listing_type filter
-- =============================================================================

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
as $$
declare
  v_offset int := greatest(0, (greatest(1, p_page) - 1) * least(50, greatest(1, p_page_size)));
  v_page_size int := least(50, greatest(1, p_page_size));
  v_query text := coalesce(p_query, '');
  v_tsquery tsquery := websearch_to_tsquery('english', v_query);
  v_total int;
  v_results json;
begin
  select count(*) into v_total
  from listing l
  join profile p on p.id = l.seller_profile_id
  left join category c on c.id = l.category_id
  where l.status = 'active'
    and l.moderation_status = 'approved'
    and (l.expires_at is null or l.expires_at > now())
    and (p_category_id is null or l.category_id = p_category_id)
    and (p_subcategory_id is null or l.category_id = p_subcategory_id)
    and (p_county is null or l.location_id = p_county)
    and (p_locality is null or l.description ilike '%' || p_locality || '%')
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
      l.id,
      l.slug,
      l.title,
      l.price,
      l.price_unit,
      l.condition::text as condition,
      l.is_featured,
      l.created_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      co.name as county_name,
      p.id as seller_profile_id,
      p.account_type as seller_type,
      (
        select li.image_url
        from listing_image li
        where li.listing_id = l.id and li.is_primary
        limit 1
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
      and (l.expires_at is null or l.expires_at > now())
      and (p_category_id is null or l.category_id = p_category_id)
      and (p_subcategory_id is null or l.category_id = p_subcategory_id)
      and (p_county is null or l.location_id = p_county)
      and (p_locality is null or l.description ilike '%' || p_locality || '%')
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
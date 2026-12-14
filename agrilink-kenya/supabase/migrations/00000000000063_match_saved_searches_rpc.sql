-- D7-006: matching RPCs (Direction A + B)
-- §5.8.1 R2 (Direction A — immediate matching on save)
-- §5.8.1 R3 (Direction B — new listing matching)
-- §5.8.1 R4 (duplicate alert prevention — ON CONFLICT DO NOTHING)
-- §5.8.1 R8 (expired listings don't trigger matches — status = 'active' filter)

-- Direction A: find existing active listings matching a saved search's criteria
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
set search_path = public
as $$
declare
  v_criteria jsonb;
  v_preferences jsonb;
  v_category_id text;
  v_min_price numeric;
  v_max_price numeric;
  v_county text;
  v_locality text;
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
  v_county := v_criteria->>'county';
  v_locality := v_criteria->>'locality';

  return query
  select
    l.id,
    0.5::numeric as relevance_score,
    'Matched saved search criteria'::text as explanation
  from listing l
  where l.status = 'active'
    and (v_category_id is null or l.category_id = v_category_id::uuid)
    and (v_min_price is null or l.price >= v_min_price)
    and (v_max_price is null or l.price <= v_max_price)
    and (
      v_county is null or exists (
        select 1 from county c where c.id = l.location_id and c.name = v_county
      )
    )
    and (
      v_locality is null or l.locality = v_locality
    )
  order by l.created_at desc
  limit 100;

  -- Insert match records (dedup via ON CONFLICT DO NOTHING)
  insert into saved_search_match (saved_search_id, listing_id, relevance_score, explanation)
  select
    p_saved_search_id,
    l.id,
    0.5::numeric,
    'Matched saved search criteria'
  from listing l
  where l.status = 'active'
    and (v_category_id is null or l.category_id = v_category_id::uuid)
    and (v_min_price is null or l.price >= v_min_price)
    and (v_max_price is null or l.price <= v_max_price)
    and (
      v_county is null or exists (
        select 1 from county c where c.id = l.location_id and c.name = v_county
      )
    )
    and (
      v_locality is null or l.locality = v_locality
    )
  order by l.created_at desc
  limit 100
  on conflict (saved_search_id, listing_id) do nothing;
end;
$$;

-- Direction B: find saved searches whose criteria match a new listing
create or replace function match_saved_searches_for_listing(
  p_listing_id uuid
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
  v_listing record;
begin
  select id, category_id, price, location_id, locality, status
  into v_listing
  from listing
  where id = p_listing_id and status = 'active';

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
      (ss.search_criteria->>'locality') is null
      or ss.search_criteria->>'locality' = v_listing.locality
    )
  on conflict (saved_search_id, listing_id) do nothing;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function match_listings_for_saved_search(uuid) to authenticated;
grant execute on function match_saved_searches_for_listing(uuid) to authenticated;
-- Create search_service_offerings and search_institutional_offerings RPCs.
-- Dependencies: migration 80 (service_offering), migration 82 (institutional_offering).
-- P9-R2, P9-R5: search RPCs for new offering types with explicit enum casts.
-- Rollback: DROP FUNCTION for both.

create or replace function search_service_offerings(
  p_query text default null,
  p_category_id uuid default null,
  p_county_id uuid default null,
  p_pricing_model text default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_sort text default 'recent',
  p_limit int default 20,
  p_offset int default 0,
  p_buyer_profile_id uuid default null
) returns json
language plpgsql
stable
security definer
as $$
declare
  v_limit int := least(50, greatest(1, p_limit));
  v_offset int := greatest(0, p_offset);
  v_query text := coalesce(p_query, '');
  v_tsquery tsquery := websearch_to_tsquery('english', v_query);
  v_total int;
  v_results json;
begin
  select count(*) into v_total
  from service_offering s
  where s.status = 'active'
    and s.moderation_status = 'approved'
    and (p_category_id is null or s.category_id = p_category_id)
    and (p_min_price is null or s.price >= p_min_price)
    and (p_max_price is null or s.price <= p_max_price)
    and (p_pricing_model is null or s.pricing_model = p_pricing_model::service_pricing_model_enum)
    and (
      v_tsquery = ''::tsquery
      or s.search_vector @@ v_tsquery
      or similarity(s.title, v_query) > 0.1
    );

  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_results
  from (
    select
      s.id,
      s.slug,
      s.title,
      s.description,
      s.price,
      s.pricing_model::text as pricing_model,
      s.created_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      s.provider_profile_id
    from service_offering s
    left join category c on c.id = s.category_id
    where s.status = 'active'
      and s.moderation_status = 'approved'
      and (p_category_id is null or s.category_id = p_category_id)
      and (p_min_price is null or s.price >= p_min_price)
      and (p_max_price is null or s.price <= p_max_price)
      and (p_pricing_model is null or s.pricing_model = p_pricing_model::service_pricing_model_enum)
      and (
        v_tsquery = ''::tsquery
        or s.search_vector @@ v_tsquery
        or similarity(s.title, v_query) > 0.1
      )
    order by
      case when p_sort = 'price_low' then s.price end asc nulls last,
      case when p_sort = 'price_high' then s.price end desc nulls last,
      s.created_at desc
    limit v_limit
    offset v_offset
  ) t;

  return json_build_object('data', v_results, 'total', v_total);
end;
$$;

grant execute on function search_service_offerings(text, uuid, uuid, text, numeric, numeric, text, int, int, uuid) to authenticated;

create or replace function search_institutional_offerings(
  p_query text default null,
  p_category_id uuid default null,
  p_institution_type text default null,
  p_offering_type text default null,
  p_min_loan_amount numeric default null,
  p_max_loan_amount numeric default null,
  p_county_id uuid default null,
  p_sort text default 'recent',
  p_limit int default 20,
  p_offset int default 0
) returns json
language plpgsql
stable
security definer
as $$
declare
  v_limit int := least(50, greatest(1, p_limit));
  v_offset int := greatest(0, p_offset);
  v_query text := coalesce(p_query, '');
  v_tsquery tsquery := websearch_to_tsquery('english', v_query);
  v_total int;
  v_results json;
begin
  select count(*) into v_total
  from institutional_offering io
  join organisation org on org.id = io.organisation_id
  where io.status = 'active'
    and io.moderation_status = 'approved'
    and (p_category_id is null or io.category_id = p_category_id)
    and (p_institution_type is null or org.organisation_type = p_institution_type::organisation_type_enum)
    and (p_offering_type is null or io.offering_type = p_offering_type::institutional_offering_type_enum)
    and (p_min_loan_amount is null or io.loan_amount_max >= p_min_loan_amount)
    and (p_max_loan_amount is null or io.loan_amount_min <= p_max_loan_amount)
    and (
      v_tsquery = ''::tsquery
      or io.search_vector @@ v_tsquery
      or similarity(io.title, v_query) > 0.1
    );

  select coalesce(json_agg(row_to_json(t)), '[]'::json) into v_results
  from (
    select
      io.id,
      io.slug,
      io.title,
      io.description,
      io.offering_type::text as offering_type,
      io.loan_amount_min,
      io.loan_amount_max,
      io.interest_rate_min,
      io.interest_rate_max,
      io.application_method::text as application_method,
      io.external_application_url,
      io.created_at,
      c.id as category_id,
      c.name as category_name,
      c.slug as category_slug,
      org.id as organisation_id,
      org.name as organisation_name,
      org.verification_status::text as verification_status
    from institutional_offering io
    left join category c on c.id = io.category_id
    join organisation org on org.id = io.organisation_id
    where io.status = 'active'
      and io.moderation_status = 'approved'
      and (p_category_id is null or io.category_id = p_category_id)
      and (p_institution_type is null or org.organisation_type = p_institution_type::organisation_type_enum)
      and (p_offering_type is null or io.offering_type = p_offering_type::institutional_offering_type_enum)
      and (p_min_loan_amount is null or io.loan_amount_max >= p_min_loan_amount)
      and (p_max_loan_amount is null or io.loan_amount_min <= p_max_loan_amount)
      and (
        v_tsquery = ''::tsquery
        or io.search_vector @@ v_tsquery
        or similarity(io.title, v_query) > 0.1
      )
    order by
      case when p_sort = 'rate_low' then io.interest_rate_min end asc nulls last,
      io.created_at desc
    limit v_limit
    offset v_offset
  ) t;

  return json_build_object('data', v_results, 'total', v_total);
end;
$$;

grant execute on function search_institutional_offerings(text, uuid, text, text, numeric, numeric, uuid, text, int, int) to authenticated;
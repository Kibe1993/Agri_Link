-- P8-004: admin overview PL/pgSQL function
-- Spec: §5.12.1 R3, §5.7.1 R23
-- Fix: F8.1, F8.7

create or replace function get_admin_overview()
returns json
language sql
security definer
set search_path = public
as $$
  select json_build_object(
    'total_users', (select count(*) from profile),
    'new_users_30d', (select count(*) from profile where created_at > now() - interval '30 days'),
    'active_sellers', (select count(*) from profile where is_active = true and account_type in ('individual', 'business', 'service_provider')),
    'active_listings', (select count(*) from listing where status = 'active'),
    'pending_moderation', (select count(*) from listing where moderation_status = 'pending_review'),
    'paid_listings', (select count(*) from payment where status = 'successful' and payment_purpose = 'listing_fee'),
    'gross_revenue', (select coalesce(sum(amount), 0) from payment where status = 'successful'),
    'net_revenue', (select coalesce(sum(amount), 0) from payment where status = 'successful') - (select coalesce(sum(amount), 0) from payment where status in ('reversed', 'failed')),
    'reversals', (select count(*) from payment where status = 'reversed'),
    'failed_payments', (select count(*) from payment where status = 'failed'),
    'reported_listings', (select count(*) from report where status = 'open'),
    'user_growth', (
      select coalesce(json_agg(json_build_object('date', date_trunc('day', created_at), 'count', cnt)), '[]'::json)
      from (
        select date_trunc('day', created_at) as created_at, count(*) as cnt
        from profile
        where created_at > now() - interval '30 days'
        group by date_trunc('day', created_at)
        order by date_trunc('day', created_at)
      ) ug
    ),
    'listings_created', (
      select coalesce(json_agg(json_build_object('date', date_trunc('day', created_at), 'count', cnt)), '[]'::json)
      from (
        select date_trunc('day', created_at) as created_at, count(*) as cnt
        from listing
        where created_at > now() - interval '30 days'
        group by date_trunc('day', created_at)
        order by date_trunc('day', created_at)
      ) lc
    ),
    'revenue', (
      select coalesce(json_agg(json_build_object('date', date_trunc('day', created_at), 'amount', amt)), '[]'::json)
      from (
        select date_trunc('day', created_at) as created_at, sum(amount) as amt
        from payment
        where status = 'successful' and created_at > now() - interval '30 days'
        group by date_trunc('day', created_at)
        order by date_trunc('day', created_at)
      ) rev
    ),
    'category_distribution', (
      select coalesce(json_agg(json_build_object('category', c.name, 'count', cnt)), '[]'::json)
      from (
        select category_id, count(*) as cnt
        from listing
        where status = 'active'
        group by category_id
      ) cd
      join category c on c.id = cd.category_id
    ),
    'county_distribution', (
      select coalesce(json_agg(json_build_object('county', coalesce(ct.name, 'Unknown'), 'count', cnt)), '[]'::json)
      from (
        select county_id, count(*) as cnt
        from listing l
        left join profile p on p.id = l.seller_profile_id
        where l.status = 'active'
        group by p.county_id
      ) cd
      left join county ct on ct.id = cd.county_id
    )
  );
$$;

grant execute on function get_admin_overview() to authenticated;
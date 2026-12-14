-- D4-001: recommendation_weight table + seed defaults
-- §5.5.1 R5 (configurable weighted scoring), §6.7 (data constraints)

create type if not exists recommendation_weight_key_enum as enum (
  'category_match',
  'geographic_relevance',
  'attribute_compatibility',
  'price_compatibility',
  'listing_freshness',
  'seller_reliability'
);

create table if not exists recommendation_weight (
  id uuid primary key default gen_random_uuid(),
  weight_key recommendation_weight_key_enum not null unique,
  weight_value numeric(5,2) not null check (weight_value >= 0 and weight_value <= 100),
  updated_by text,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table recommendation_weight enable row level security;

create policy "admin_read_weights"
  on recommendation_weight for select
  using (is_admin());

create policy "admin_write_weights"
  on recommendation_weight for all
  using (is_admin())
  with check (is_admin());

insert into recommendation_weight (weight_key, weight_value) values
  ('category_match', 30.00),
  ('geographic_relevance', 25.00),
  ('attribute_compatibility', 20.00),
  ('price_compatibility', 10.00),
  ('listing_freshness', 10.00),
  ('seller_reliability', 5.00)
on conflict (weight_key) do nothing;
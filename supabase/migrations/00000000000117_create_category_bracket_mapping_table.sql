-- Migration 117: Create category_bracket_mapping table + seed default mappings + RLS
-- Maps categories to commercial pricing brackets per posting activity.
-- Backend resolves classification from this mapping (not user identity).

create table if not exists category_bracket_mapping (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references category(id) on delete cascade,
  bracket_id uuid not null references commercial_pricing_bracket(id) on delete restrict,
  activity posting_activity_enum not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references profile(id) on delete set null,
  unique (category_id, activity)
);

-- Seed default mappings by joining existing category rows by slug.
-- Uses on conflict do nothing — only inserts where the category slug exists.
-- Maps to bracket IDs via subquery on commercial_pricing_bracket.name.
do $$
declare
  v_farmer uuid;
  v_supplier uuid;
  v_service uuid;
  v_institution uuid;
begin
  select id into v_farmer from commercial_pricing_bracket where name = 'farmer_producer';
  select id into v_supplier from commercial_pricing_bracket where name = 'supplier_dealer';
  select id into v_service from commercial_pricing_bracket where name = 'service_provider';
  select id into v_institution from commercial_pricing_bracket where name = 'institution_financial';

  -- Farmer/Producer: produce and livestock categories
  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_farmer, 'sell_produce'::posting_activity_enum
  from category c
  where c.slug in ('maize', 'beans', 'rice', 'potatoes', 'tomatoes', 'onions', 'avocados', 'bananas',
                   'crops-produce', 'fresh-milk', 'honey', 'meat', 'dairy-animal-products')
  on conflict (category_id, activity) do nothing;

  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_farmer, 'sell_livestock'::posting_activity_enum
  from category c
  where c.slug in ('cattle', 'goats', 'sheep', 'pigs', 'rabbits', 'camels', 'livestock',
                   'broilers', 'layers', 'indigenous-chickens', 'eggs', 'poultry')
  on conflict (category_id, activity) do nothing;

  -- Supplier/Dealer: inputs and equipment categories
  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_supplier, 'advertise_inputs'::posting_activity_enum
  from category c
  where c.slug in ('seeds', 'fertilisers', 'animal-feeds', 'veterinary-supplies', 'agricultural-inputs')
  on conflict (category_id, activity) do nothing;

  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_supplier, 'advertise_equipment'::posting_activity_enum
  from category c
  where c.slug in ('tractors', 'ploughs', 'irrigation-equipment', 'sprayers', 'equipment-machinery')
  on conflict (category_id, activity) do nothing;

  -- Service Provider: service categories
  insert into category_bracket_mapping (category_id, bracket_id, activity)
  select c.id, v_service, 'offer_service'::posting_activity_enum
  from category c
  where c.slug in ('transport', 'ploughing', 'veterinary-services', 'farm-labour', 'agricultural-services')
  on conflict (category_id, activity) do nothing;
end $$;

-- Index for fast lookup
create index if not exists idx_category_mapping_lookup
  on category_bracket_mapping(category_id, activity) where is_active = true;

-- RLS: public can read active mappings; admin can manage all
alter table category_bracket_mapping enable row level security;

drop policy if exists "public read active mappings" on category_bracket_mapping;
create policy "public read active mappings"
  on category_bracket_mapping for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "admin manage mappings" on category_bracket_mapping;
create policy "admin manage mappings"
  on category_bracket_mapping for all
  to authenticated
  using (is_admin())
  with check (is_admin());

comment on table category_bracket_mapping is
  'Maps categories to commercial pricing brackets per posting activity. Backend resolves classification from this mapping. Admin-managed, data-driven. Extends existing category taxonomy.';
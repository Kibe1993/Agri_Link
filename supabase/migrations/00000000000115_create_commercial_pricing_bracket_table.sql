-- Migration 115: Create commercial_pricing_bracket table + seed 4 brackets + RLS
-- Four configurable pricing brackets: Farmer/Producer, Supplier/Dealer, Service Provider, Institution/Financial

create table if not exists commercial_pricing_bracket (
  id uuid primary key default gen_random_uuid(),
  name commercial_bracket_enum not null unique,
  display_name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references profile(id) on delete set null
);

-- Seed the 4 default brackets
insert into commercial_pricing_bracket (name, display_name, description)
values
  ('farmer_producer', 'Farmer/Producer', 'Farmers and livestock keepers selling their own produce or animals'),
  ('supplier_dealer', 'Supplier/Dealer', 'Agricultural input suppliers and equipment dealers'),
  ('service_provider', 'Service Provider', 'Agricultural service providers (vet, tractor hire, transport, etc.)'),
  ('institution_financial', 'Institution/Financial Provider', 'Cooperatives, SACCOs, financial institutions, agricultural institutions')
on conflict (name) do nothing;

-- RLS: public can read active brackets; admin can manage all
alter table commercial_pricing_bracket enable row level security;

drop policy if exists "public read active brackets" on commercial_pricing_bracket;
create policy "public read active brackets"
  on commercial_pricing_bracket for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "admin manage brackets" on commercial_pricing_bracket;
create policy "admin manage brackets"
  on commercial_pricing_bracket for all
  to authenticated
  using (is_admin())
  with check (is_admin());

comment on table commercial_pricing_bracket is
  'Configurable commercial pricing brackets. Admin-managed. Data-driven — no hardcoded charges in application code.';
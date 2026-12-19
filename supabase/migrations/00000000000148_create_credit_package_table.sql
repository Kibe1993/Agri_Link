-- Migration 148: Create credit_package table + seed account-specific packages
-- Account-specific credit packages. Different bundles per commercial bracket.
-- Replaces hardcoded pricing_config keys (credit_bundle_5, credit_bundle_10, credit_bundle_20).
-- One unified credit currency — different packages per account type, all in one ledger.

create table if not exists credit_package (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references commercial_pricing_bracket(id) on delete cascade,
  credits int not null,
  price numeric(12,2) not null,
  currency text not null default 'KES',
  display_name text not null,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references profile(id) on delete set null,
  constraint chk_credit_package_positive_credits check (credits > 0),
  constraint chk_credit_package_positive_price check (price > 0)
);

create index if not exists idx_credit_package_bracket on credit_package(bracket_id);
create index if not exists idx_credit_package_active on credit_package(bracket_id, is_active);

-- RLS: public can read active packages; admin can manage all
alter table credit_package enable row level security;

drop policy if exists "public read active credit packages" on credit_package;
create policy "public read active credit packages"
  on credit_package for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "admin manage credit packages" on credit_package;
create policy "admin manage credit packages"
  on credit_package for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- Seed account-specific packages per the implementation contract:
-- Farmer: 3 credits / KSh 90
-- Supplier: 1/KSh 40, 5/KSh 150, 15/KSh 400, 40/KSh 1000
-- Service provider: 5/KSh 150
insert into credit_package (bracket_id, credits, price, display_name, sort_order)
select cpb.id, seed.credits, seed.price, seed.display_name, seed.sort_order
from (values
  ('farmer_producer'::commercial_bracket_enum, 3, 90.00, 'Starter Bundle — 3 Credits', 1),
  ('supplier_dealer'::commercial_bracket_enum, 1, 40.00, 'Single Credit', 1),
  ('supplier_dealer'::commercial_bracket_enum, 5, 150.00, 'Small Bundle — 5 Credits', 2),
  ('supplier_dealer'::commercial_bracket_enum, 15, 400.00, 'Medium Bundle — 15 Credits', 3),
  ('supplier_dealer'::commercial_bracket_enum, 40, 1000.00, 'Large Bundle — 40 Credits', 4),
  ('service_provider'::commercial_bracket_enum, 5, 150.00, 'Starter Bundle — 5 Credits', 1)
) as seed(bracket_name, credits, price, display_name, sort_order)
join commercial_pricing_bracket cpb on cpb.name = seed.bracket_name
on conflict do nothing;

-- Add reference price for pay-as-you-go credits (per single credit, no package)
insert into pricing_config (key, value, description)
values ('credit_reference_price', 40.00, 'Reference price per single credit for pay-as-you-go (no package)')
on conflict (key) do nothing;

-- Add default publication credit cost (credits required to publish one listing)
insert into pricing_config (key, value, description)
values ('publication_credit_cost_default', 1.00, 'Default credit cost to publish a listing (overridable per bracket via bracket_token_rate.credit_cost)')
on conflict (key) do nothing;

comment on table credit_package is
  'Account-specific credit packages. Different bundles per commercial bracket. One unified credit currency. Admin-managed.';
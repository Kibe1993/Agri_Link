-- Create pricing_rule table with resolve_price RPC.
-- Dependencies: migration 86 (pricing_action_enum), migration 73 (offering_family_enum),
--   migration 70 (capability_enum), migration 84 (subscription_package_enum), migration 15 (is_admin).
-- Correction 8: deterministic resolution with specificity + priority.
-- Rollback: DROP FUNCTION resolve_price + DROP TABLE pricing_rule.

create table if not exists pricing_rule (
  id uuid primary key default gen_random_uuid(),
  rule_key text not null unique,
  offering_family offering_family_enum,
  capability capability_enum,
  action_type pricing_action_enum,
  category_id uuid references category(id) on delete set null,
  duration_days integer,
  subscription_package subscription_package_enum,
  price numeric(12,2) not null,
  currency text not null default 'KES',
  is_active boolean not null default true,
  specificity integer not null default 0,
  priority integer not null default 0,
  description text,
  updated_by uuid references profile(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint chk_pricing_rule_price_nonneg check (price >= 0),
  constraint chk_pricing_rule_specificity_consistent check (specificity >= 0)
);

create index if not exists idx_pricing_rule_key on pricing_rule(rule_key);
create index if not exists idx_pricing_rule_family on pricing_rule(offering_family);
create index if not exists idx_pricing_rule_active on pricing_rule(is_active);
create index if not exists idx_pricing_rule_category on pricing_rule(category_id);
create index if not exists idx_pricing_rule_specificity_priority on pricing_rule(specificity desc, priority desc);

alter table pricing_rule enable row level security;

drop policy if exists "public select pricing rules" on pricing_rule;
create policy "public select pricing rules"
  on pricing_rule for select
  using (true);

drop policy if exists "admin update pricing rules" on pricing_rule;
create policy "admin update pricing rules"
  on pricing_rule for update
  using (is_admin())
  with check (is_admin());

drop policy if exists "admin insert pricing rules" on pricing_rule;
create policy "admin insert pricing rules"
  on pricing_rule for insert
  with check (is_admin());

create trigger trg_pricing_rule_updated_at
  before update on pricing_rule
  for each row execute function set_updated_at();

create or replace function resolve_price(
  p_offering_family offering_family_enum,
  p_capability capability_enum,
  p_action_type pricing_action_enum,
  p_category_id uuid,
  p_duration_days integer,
  p_subscription_package subscription_package_enum
) returns numeric(12,2)
language plpgsql
security definer
as $$
declare
  v_price numeric(12,2);
  v_count integer;
  v_specificity integer;
  v_priority integer;
begin
  select price, specificity, priority
  into v_price, v_specificity, v_priority
  from pricing_rule
  where is_active = true
    and (offering_family = p_offering_family or offering_family is null)
    and (capability = p_capability or capability is null)
    and (action_type = p_action_type or action_type is null)
    and (category_id = p_category_id or category_id is null)
    and (duration_days = p_duration_days or duration_days is null)
    and (subscription_package = p_subscription_package or subscription_package is null)
  order by specificity desc, priority desc
  limit 1;

  if v_price is not null then
    select count(*) into v_count
    from pricing_rule
    where is_active = true
      and (offering_family = p_offering_family or offering_family is null)
      and (capability = p_capability or capability is null)
      and (action_type = p_action_type or action_type is null)
      and (category_id = p_category_id or category_id is null)
      and (duration_days = p_duration_days or duration_days is null)
      and (subscription_package = p_subscription_package or subscription_package is null)
      and specificity = v_specificity
      and priority = v_priority;

    if v_count > 1 then
      raise exception 'Ambiguous pricing: % rules match with specificity % and priority %', v_count, v_specificity, v_priority;
    end if;

    return v_price;
  end if;

  return null;
end;
$$;
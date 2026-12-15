-- Create subscription table with RLS.
-- Dependencies: migration 75 (organisation), migration 84 (subscription enums), migration 08 (payment).
-- Corrections: 1 (no now() in index), 4 (exactly-one-subscriber CHECK).
-- Rollback: DROP TABLE subscription.

create table if not exists subscription (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profile(id) on delete cascade,
  organisation_id uuid references organisation(id) on delete cascade,
  payment_id uuid not null references payment(id) on delete restrict,
  payment_reference text not null unique,
  package subscription_package_enum not null,
  included_listings integer not null default 0,
  remaining_listings integer not null default 0,
  features jsonb not null default '{}'::jsonb,
  status subscription_status_enum not null default 'active',
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint chk_subscription_remaining_nonneg check (remaining_listings >= 0),
  constraint chk_subscription_remaining_le_included check (remaining_listings <= included_listings),
  constraint chk_subscription_exactly_one_subscriber check (
    (profile_id is not null and organisation_id is null) or
    (profile_id is null and organisation_id is not null)
  )
);

create index if not exists idx_subscription_profile on subscription(profile_id);
create index if not exists idx_subscription_organisation on subscription(organisation_id);
create index if not exists idx_subscription_status on subscription(status);
create index if not exists idx_subscription_package on subscription(package);
create index if not exists idx_subscription_payment on subscription(payment_id);
create index if not exists idx_subscription_payment_reference on subscription(payment_reference);
create index if not exists idx_subscription_profile_active on subscription(profile_id, status, expires_at);
create index if not exists idx_subscription_org_active on subscription(organisation_id, status, expires_at);

alter table subscription enable row level security;

drop policy if exists "owner select own subscription" on subscription;
create policy "owner select own subscription"
  on subscription for select
  using (profile_id = current_profile_id());

drop policy if exists "org member select subscription" on subscription;
create policy "org member select subscription"
  on subscription for select
  using (organisation_id is not null and current_profile_is_org_member(organisation_id));

drop policy if exists "admin all subscription" on subscription;
create policy "admin all subscription"
  on subscription for all
  using (is_admin())
  with check (is_admin());

create trigger trg_subscription_updated_at
  before update on subscription
  for each row execute function set_updated_at();
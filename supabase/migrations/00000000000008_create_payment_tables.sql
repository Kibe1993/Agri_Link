-- Payment, listing_credit, credit_transaction, pricing_config tables.

create type payment_status_enum as enum ('initiated', 'pending', 'successful', 'failed', 'cancelled', 'reversed');
create type payment_purpose_enum as enum ('listing_fee', 'credit_bundle', 'featured_upgrade', 'business_subscription', 'renewal');
create type credit_transaction_type_enum as enum ('purchase', 'consumption', 'refund');

create table if not exists payment (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  listing_id uuid references listing(id) on delete set null,
  amount numeric(12,2) not null,
  currency text not null default 'KES',
  status payment_status_enum not null default 'initiated',
  payment_purpose payment_purpose_enum not null,
  provider_receipt_number text unique,
  provider_checkout_id text,
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payment_profile on payment(profile_id);
create index idx_payment_status on payment(status);
create index idx_payment_checkout on payment(provider_checkout_id);
create index idx_payment_receipt on payment(provider_receipt_number) where provider_receipt_number is not null;
create index idx_payment_listing on payment(listing_id);
create index idx_payment_purpose on payment(payment_purpose);

create table if not exists listing_credit (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  payment_id uuid not null references payment(id) on delete restrict,
  credits_purchased integer not null,
  credits_remaining integer not null default 0,
  created_at timestamptz not null default now(),
  constraint credits_remaining_non_negative check (credits_remaining >= 0)
);

create index idx_listing_credit_profile on listing_credit(profile_id);

create table if not exists credit_transaction (
  id uuid primary key default gen_random_uuid(),
  credit_id uuid not null references listing_credit(id) on delete restrict,
  listing_id uuid references listing(id) on delete set null,
  transaction_type credit_transaction_type_enum not null,
  amount integer not null,
  created_at timestamptz not null default now()
);

create index idx_credit_transaction_credit on credit_transaction(credit_id);
create index idx_credit_transaction_listing on credit_transaction(listing_id);

create table if not exists pricing_config (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value numeric(12,2) not null,
  description text,
  updated_by uuid references profile(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Trigger for updated_at on payment
create trigger trg_payment_updated_at
  before update on payment
  for each row execute function set_updated_at();

-- RLS
alter table payment enable row level security;
alter table listing_credit enable row level security;
alter table credit_transaction enable row level security;
alter table pricing_config enable row level security;

-- Users can read their own payments
create policy "user read own payments"
  on payment for select
  to authenticated
  using (profile_id = current_profile_id());

-- Users can read their own credits
create policy "user read own credits"
  on listing_credit for select
  to authenticated
  using (profile_id = current_profile_id());

-- Users can read their own credit transactions
create policy "user read own credit transactions"
  on credit_transaction for select
  to authenticated
  using (
    exists (
      select 1 from listing_credit
      where listing_credit.id = credit_transaction.credit_id
      and listing_credit.profile_id = current_profile_id()
    )
  );

-- Pricing config is publicly readable
create policy "public read pricing config"
  on pricing_config for select
  using (true);
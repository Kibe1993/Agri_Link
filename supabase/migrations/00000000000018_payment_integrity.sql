-- Payment integrity: fulfilment status, pricing snapshot, idempotency, callback events, duplicate prevention.

-- 1. Fulfilment status enum (separate from payment status)
create type fulfilment_status_enum as enum ('pending', 'fulfilled', 'failed');

-- 2. Add integrity columns to payment table
alter table payment
  add column fulfilment_status fulfilment_status_enum not null default 'pending',
  add column pricing_snapshot jsonb,
  add column idempotency_key text unique,
  add column phone text,
  add column confirmed_at timestamptz,
  add column provider_request_id text,
  add column payment_provider text not null default 'mpesa_daraja',
  add column correlation_id uuid;

-- 3. Add administrative_adjustment to credit_transaction_type_enum
alter type credit_transaction_type_enum add value if not exists 'administrative_adjustment';

-- 4. Callback event table for audit and replay
create table if not exists callback_event (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid references payment(id) on delete cascade,
  provider_checkout_id text,
  payload_hash text not null,
  raw_payload jsonb not null,
  verified boolean not null default false,
  result_code text,
  result_desc text,
  created_at timestamptz not null default now()
);

create index idx_callback_event_payment on callback_event(payment_id);
create index idx_callback_event_hash on callback_event(payload_hash);
create index idx_callback_event_checkout on callback_event(provider_checkout_id);

-- RLS: service-role only — no authenticated SELECT
alter table callback_event enable row level security;
create policy "service role all callback_event"
  on callback_event for all
  to service_role
  using (true)
  with check (true);

-- 5. Partial unique index: one active payment per listing per purpose
-- Prevents concurrent duplicate payment initiation at the DB level
create unique index payment_active_per_listing_purpose
  on payment(listing_id, payment_purpose)
  where listing_id is not null
  and status in ('initiated', 'pending', 'successful');
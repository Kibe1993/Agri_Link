-- D6-001: behavioural_event table
-- §5.7.1 R1 (tracked events), R7 (privacy), §6.3 (data constraints)

create type if not exists behavioural_event_type_enum as enum (
  'search_executed',
  'filters_selected',
  'listing_viewed',
  'listing_saved',
  'seller_contacted',
  'enquiry_made',
  'negative_feedback',
  'recommendation_dismissed'
);

create table if not exists behavioural_event (
  id uuid primary key default gen_random_uuid(),
  buyer_profile_id uuid not null references profile(id) on delete cascade,
  event_type behavioural_event_type_enum not null,
  event_context jsonb not null default '{}'::jsonb,
  is_explicit boolean not null default false,
  decayed_weight numeric not null default 1.0,
  created_at timestamptz not null default now()
);

create index if not exists idx_behav_buyer
  on behavioural_event(buyer_profile_id, created_at desc);

create index if not exists idx_behav_type
  on behavioural_event(buyer_profile_id, event_type);

create index if not exists idx_behav_context
  on behavioural_event using gin (event_context);

alter table behavioural_event enable row level security;

create policy "buyer_read_own_events"
  on behavioural_event for select
  using (buyer_profile_id = current_profile_id());

create policy "service_role_write_events"
  on behavioural_event for insert
  with check (true);
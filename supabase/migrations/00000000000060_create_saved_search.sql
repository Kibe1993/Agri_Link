-- D7-003: saved_search table
-- §5.8.1 R1 (saved search creation), §6.1 (data constraints), R5 (alert frequency)

create type if not exists alert_frequency_enum as enum (
  'instant',
  'daily',
  'weekly',
  'disabled'
);

create table if not exists saved_search (
  id uuid primary key default gen_random_uuid(),
  buyer_profile_id uuid not null references profile(id) on delete cascade,
  name text not null,
  search_criteria jsonb not null default '{}'::jsonb,
  preferences jsonb not null default '{}'::jsonb,
  alert_frequency alert_frequency_enum not null default 'instant',
  is_paused boolean not null default false,
  criteria_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_saved_search_buyer_criteria unique (buyer_profile_id, criteria_hash)
);

create index if not exists idx_saved_search_buyer
  on saved_search(buyer_profile_id, created_at desc);

create index if not exists idx_saved_search_active
  on saved_search(buyer_profile_id)
  where is_paused = false;

alter table saved_search enable row level security;

create policy "buyer_manage_own_saved_searches"
  on saved_search for all
  using (buyer_profile_id = current_profile_id())
  with check (buyer_profile_id = current_profile_id());
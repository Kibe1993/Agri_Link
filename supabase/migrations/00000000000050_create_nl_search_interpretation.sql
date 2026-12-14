-- D3-004: Create nl_search_interpretation table
-- Spec: §6.8 (NL search interpretation data constraints)
-- Spec: §5.4.1 R6 (NL search interpretation logged)

create table nl_search_interpretation (
  id uuid primary key default gen_random_uuid(),
  buyer_profile_id uuid references profile (id) on delete set null,
  raw_phrase text not null,
  interpreted_filters jsonb not null default '{}',
  interpretation_confidence numeric not null default 0,
  is_confirmed boolean not null default false,
  fallback_used boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_nl_interpretation_buyer on nl_search_interpretation (buyer_profile_id);
create index idx_nl_interpretation_created on nl_search_interpretation (created_at desc);

alter table nl_search_interpretation enable row level security;

-- Owner can read own interpretations
create policy nl_interpretation_select_own
  on nl_search_interpretation for select
  using (buyer_profile_id is null or buyer_profile_id = current_profile_id());

-- Service-role writes (anonymous interpretations have buyer_profile_id = null)
create policy nl_interpretation_insert
  on nl_search_interpretation for insert
  with check (true);
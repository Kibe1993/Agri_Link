-- D7-004: saved_search_match table
-- §5.8.1 R4 (duplicate alert prevention — unique constraint), §6.2 (data constraints)

create table if not exists saved_search_match (
  id uuid primary key default gen_random_uuid(),
  saved_search_id uuid not null references saved_search(id) on delete cascade,
  listing_id uuid not null references listing(id) on delete cascade,
  relevance_score numeric(5,4),
  explanation text,
  notification_sent boolean not null default false,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint uq_saved_search_match unique (saved_search_id, listing_id)
);

create index if not exists idx_ssm_search
  on saved_search_match(saved_search_id, created_at desc);

create index if not exists idx_ssm_listing
  on saved_search_match(listing_id);

create index if not exists idx_ssm_unnotified
  on saved_search_match(saved_search_id)
  where notification_sent = false;

alter table saved_search_match enable row level security;

create policy "buyer_read_own_matches"
  on saved_search_match for select
  using (
    exists (
      select 1 from saved_search ss
      where ss.id = saved_search_id
        and ss.buyer_profile_id = current_profile_id()
    )
  );

create policy "service_role_write_matches"
  on saved_search_match for insert
  with check (true);

create policy "service_role_update_matches"
  on saved_search_match for update
  using (true)
  with check (true);
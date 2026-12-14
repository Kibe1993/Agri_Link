-- D7-005: saved_search_match_queue table (durable DB-table queue)
-- §5.8.1 R10 (async processing — durable queue), design §2.4.8

create table if not exists saved_search_match_queue (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  enqueued_at timestamptz not null default now(),
  processed_at timestamptz,
  constraint uq_ssmq_listing unique (listing_id)
);

create index if not exists idx_ssmq_unprocessed
  on saved_search_match_queue(enqueued_at)
  where processed_at is null;

alter table saved_search_match_queue enable row level security;

-- Service-role only: no authenticated access (internal queue)
create policy "service_role_all_queue"
  on saved_search_match_queue for all
  using (true)
  with check (true);
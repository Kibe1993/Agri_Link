-- Migration 122: Create saved_seller table with RLS + indexes
-- Allows users to bookmark suppliers/service providers (separate from favorite listings).

create table if not exists saved_seller (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  seller_profile_id uuid not null references profile(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (profile_id, seller_profile_id),
  constraint chk_not_self check (profile_id != seller_profile_id)
);

create index if not exists idx_saved_seller_profile on saved_seller(profile_id);
create index if not exists idx_saved_seller_seller on saved_seller(seller_profile_id);

-- RLS: owner can manage own saved sellers. No public read.
alter table saved_seller enable row level security;

drop policy if exists "owner manage saved sellers" on saved_seller;
create policy "owner manage saved sellers"
  on saved_seller for all
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());

comment on table saved_seller is
  'Bookmarked suppliers/service providers. Separate from favorite (listing bookmarks). Owner-only access. Cannot save self.';
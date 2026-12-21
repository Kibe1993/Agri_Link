-- Migration 189: Create listing_reaction and comment_reaction tables with RLS.
-- Separate tables (no polymorphic reaction table) per design §2.3.4.
-- Per-category partial unique constraints because NULLs are distinct in Postgres unique indexes.

create table listing_reaction (
  id                        uuid primary key default gen_random_uuid(),
  target_category           target_category_enum not null,
  listing_id                uuid references listing(id) on delete cascade,
  service_offering_id       uuid references service_offering(id) on delete cascade,
  institutional_offering_id uuid references institutional_offering(id) on delete cascade,
  profile_id                uuid not null references profile(id) on delete cascade,
  reaction                  reaction_type_enum not null,
  created_at                timestamptz not null default now(),
  constraint chk_listing_reaction_target check (
    (target_category = 'listing'              and listing_id is not null and service_offering_id is null and institutional_offering_id is null)
    or (target_category = 'service_offering'   and listing_id is null and service_offering_id is not null and institutional_offering_id is null)
    or (target_category = 'institutional_offering' and listing_id is null and service_offering_id is null and institutional_offering_id is not null)
  ),
  constraint uq_listing_reaction_listing unique (listing_id, profile_id),
  constraint uq_listing_reaction_service unique (service_offering_id, profile_id),
  constraint uq_listing_reaction_institution unique (institutional_offering_id, profile_id)
);

create index idx_listing_reaction_listing_counts on listing_reaction(listing_id, reaction) where listing_id is not null;
create index idx_listing_reaction_service_counts on listing_reaction(service_offering_id, reaction) where service_offering_id is not null;
create index idx_listing_reaction_institution_counts on listing_reaction(institutional_offering_id, reaction) where institutional_offering_id is not null;

create table comment_reaction (
  id          uuid primary key default gen_random_uuid(),
  comment_id  uuid not null references listing_comment(id) on delete cascade,
  profile_id  uuid not null references profile(id) on delete cascade,
  reaction    reaction_type_enum not null,
  created_at  timestamptz not null default now(),
  constraint uq_comment_reaction unique (comment_id, profile_id)
);

create index idx_comment_reaction_counts on comment_reaction(comment_id, reaction);

alter table listing_reaction enable row level security;
alter table comment_reaction enable row level security;

create policy "public read listing reactions" on listing_reaction for select using (true);
create policy "public read comment reactions" on comment_reaction for select using (true);

create policy "owner manage listing reactions" on listing_reaction for all to authenticated
  using (profile_id = current_profile_id()) with check (profile_id = current_profile_id());
create policy "owner manage comment reactions" on comment_reaction for all to authenticated
  using (profile_id = current_profile_id()) with check (profile_id = current_profile_id());
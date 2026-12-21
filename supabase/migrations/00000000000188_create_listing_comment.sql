-- Migration 188: Create listing_comment table with indexes, CHECK constraints, and RLS.
-- Hybrid adjacency-list + materialised-path thread hierarchy. Max depth 50.
-- Option B architecture: category-specific FKs + target_category discriminator + exactly-one CHECK.

create table listing_comment (
  id                        uuid primary key default gen_random_uuid(),
  target_category           target_category_enum not null,
  listing_id                uuid references listing(id) on delete cascade,
  service_offering_id       uuid references service_offering(id) on delete cascade,
  institutional_offering_id uuid references institutional_offering(id) on delete cascade,
  author_profile_id         uuid not null references profile(id) on delete cascade,
  parent_comment_id         uuid references listing_comment(id) on delete cascade,
  body                      text not null check (char_length(body) between 1 and 1000),
  body_hash                 text not null,
  path                      text not null,
  depth                     smallint not null default 0
                            check (depth >= 0 and depth <= 50),
  status                    comment_status_enum not null default 'visible',
  edited_at                 timestamptz,
  deleted_at                timestamptz,
  like_count                integer not null default 0 check (like_count >= 0),
  dislike_count             integer not null default 0 check (dislike_count >= 0),
  reply_count               integer not null default 0 check (reply_count >= 0),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),

  constraint chk_comment_target_exactly_one check (
    (target_category = 'listing'              and listing_id is not null and service_offering_id is null and institutional_offering_id is null)
    or (target_category = 'service_offering'   and listing_id is null and service_offering_id is not null and institutional_offering_id is null)
    or (target_category = 'institutional_offering' and listing_id is null and service_offering_id is null and institutional_offering_id is not null)
  ),
  constraint chk_comment_path_depth_consistent check (
    (depth = 0 and parent_comment_id is null)
    or (depth > 0 and parent_comment_id is not null)
  )
);

create unique index idx_listing_comment_path on listing_comment(path);
create index idx_comment_listing_top on listing_comment(listing_id, parent_comment_id, status, created_at desc) where deleted_at is null;
create index idx_comment_service_top on listing_comment(service_offering_id, parent_comment_id, status, created_at desc) where deleted_at is null and service_offering_id is not null;
create index idx_comment_institution_top on listing_comment(institutional_offering_id, parent_comment_id, status, created_at desc) where deleted_at is null and institutional_offering_id is not null;
create index idx_comment_parent on listing_comment(parent_comment_id, status, created_at desc) where parent_comment_id is not null;
create index idx_comment_author on listing_comment(author_profile_id, created_at desc);
create index idx_comment_body_hash on listing_comment(author_profile_id, body_hash, created_at desc);
create index idx_comment_path_pattern on listing_comment using btree (path text_pattern_ops);

create trigger trg_listing_comment_updated_at
  before update on listing_comment
  for each row execute function set_updated_at();

-- RLS
alter table listing_comment enable row level security;

create policy "public read visible comments on visible offerings"
  on listing_comment for select
  using (
    status = 'visible'
    and deleted_at is null
    and (
      (target_category = 'listing' and exists (
        select 1 from listing where listing.id = listing_comment.listing_id
          and listing.status = 'active' and listing.moderation_status = 'approved'
          and (listing.expires_at is null or listing.expires_at > now())
          and listing.deleted_at is null))
      or (target_category = 'service_offering' and exists (
        select 1 from service_offering where service_offering.id = listing_comment.service_offering_id
          and service_offering.status = 'active' and service_offering.moderation_status = 'approved'
          and (service_offering.expires_at is null or service_offering.expires_at > now())))
      or (target_category = 'institutional_offering' and exists (
        select 1 from institutional_offering where institutional_offering.id = listing_comment.institutional_offering_id
          and institutional_offering.status = 'active' and institutional_offering.moderation_status = 'approved'
          and (institutional_offering.expires_at is null or institutional_offering.expires_at > now())))
    )
  );

create policy "author read own comments"
  on listing_comment for select to authenticated
  using (author_profile_id = current_profile_id());

create policy "author insert own comments"
  on listing_comment for insert to authenticated
  with check (author_profile_id = current_profile_id());

create policy "author update own comments"
  on listing_comment for update to authenticated
  using (author_profile_id = current_profile_id())
  with check (author_profile_id = current_profile_id());
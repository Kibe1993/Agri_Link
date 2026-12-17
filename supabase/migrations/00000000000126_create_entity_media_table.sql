-- Migration 126: Create entity_media table (unified polymorphic media for listings, service offerings, institutional offerings)
-- Additive: does not modify or drop any existing table. Legacy image tables are retained (deprecated) for rollback.

create table entity_media (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('listing', 'service_offering', 'institutional_offering')),
  entity_id uuid not null,
  media_type text not null check (media_type in ('image', 'video', 'document')),
  mime_type text not null,
  storage_provider text not null,
  storage_path text not null unique,
  provider_public_id text not null,
  public_url text not null,
  thumbnail_url text,
  display_order integer not null default 0,
  is_primary boolean not null default false,
  original_filename text not null,
  size_bytes bigint not null,
  duration_seconds integer check (duration_seconds is null or duration_seconds <= 60),
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  -- Documents cannot be primary
  constraint entity_media_no_primary_document check (not (is_primary = true and media_type = 'document'))
);

create index idx_entity_media_entity on entity_media(entity_type, entity_id, display_order);
create index idx_entity_media_primary on entity_media(entity_type, entity_id) where is_primary = true;
create index idx_entity_media_type on entity_media(entity_type, entity_id, media_type);

comment on table entity_media is 'Unified polymorphic media table for all sellable entity types. The polymorphic entity_id has NO hard FK — ownership is enforced by RLS + the media service layer. This is an intentional trade-off documented in the sellable_media design.';

-- RLS
alter table entity_media enable row level security;

-- Public can read all entity_media (buyer-facing gallery)
create policy "public read entity_media"
  on entity_media for select
  using (true);

-- Owners can insert (ownership verified via subquery per entity_type)
create policy "owner insert entity_media"
  on entity_media for insert
  with check (
    (entity_type = 'listing' and exists (
      select 1 from listing l where l.id = entity_id and l.seller_profile_id = current_profile_id()
    ))
    or (entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = entity_id and so.provider_profile_id = current_profile_id()
    ))
    or (entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = entity_id and io.created_by = current_profile_id()
    ))
  );

-- Owners can update
create policy "owner update entity_media"
  on entity_media for update
  using (
    (entity_type = 'listing' and exists (
      select 1 from listing l where l.id = entity_id and l.seller_profile_id = current_profile_id()
    ))
    or (entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = entity_id and so.provider_profile_id = current_profile_id()
    ))
    or (entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = entity_id and io.created_by = current_profile_id()
    ))
  )
  with check (
    (entity_type = 'listing' and exists (
      select 1 from listing l where l.id = entity_id and l.seller_profile_id = current_profile_id()
    ))
    or (entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = entity_id and so.provider_profile_id = current_profile_id()
    ))
    or (entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = entity_id and io.created_by = current_profile_id()
    ))
  );

-- Owners can delete
create policy "owner delete entity_media"
  on entity_media for delete
  using (
    (entity_type = 'listing' and exists (
      select 1 from listing l where l.id = entity_id and l.seller_profile_id = current_profile_id()
    ))
    or (entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = entity_id and so.provider_profile_id = current_profile_id()
    ))
    or (entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = entity_id and io.created_by = current_profile_id()
    ))
  );
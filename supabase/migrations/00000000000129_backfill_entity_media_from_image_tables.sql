-- Migration 129: Backfill entity_media from legacy image tables (idempotent)
-- Additive: does NOT drop or alter legacy tables. They are retained (deprecated) for rollback.
-- ON CONFLICT (storage_path) DO NOTHING makes this idempotent.

-- Backfill from listing_image
insert into entity_media (
  entity_type, entity_id, media_type, mime_type, storage_provider,
  storage_path, provider_public_id, public_url, thumbnail_url,
  display_order, is_primary, original_filename, size_bytes, created_at
)
select
  'listing',
  listing_id,
  'image',
  'image/jpeg',
  'supabase_storage',
  storage_path,
  storage_path,
  coalesce(image_url, ''),
  thumbnail_url,
  display_order,
  is_primary,
  storage_path,
  0,
  created_at
from listing_image
on conflict (storage_path) do nothing;

-- Backfill from service_offering_image
insert into entity_media (
  entity_type, entity_id, media_type, mime_type, storage_provider,
  storage_path, provider_public_id, public_url, thumbnail_url,
  display_order, is_primary, original_filename, size_bytes, created_at
)
select
  'service_offering',
  service_offering_id,
  'image',
  'image/jpeg',
  'supabase_storage',
  storage_path,
  storage_path,
  coalesce(image_url, ''),
  thumbnail_url,
  display_order,
  is_primary,
  storage_path,
  0,
  created_at
from service_offering_image
on conflict (storage_path) do nothing;

-- Backfill from institutional_offering_image
insert into entity_media (
  entity_type, entity_id, media_type, mime_type, storage_provider,
  storage_path, provider_public_id, public_url, thumbnail_url,
  display_order, is_primary, original_filename, size_bytes, created_at
)
select
  'institutional_offering',
  institutional_offering_id,
  'image',
  'image/jpeg',
  'supabase_storage',
  storage_path,
  storage_path,
  coalesce(image_url, ''),
  thumbnail_url,
  display_order,
  is_primary,
  storage_path,
  0,
  created_at
from institutional_offering_image
on conflict (storage_path) do nothing;

comment on table listing_image is 'DEPRECATED: Backfilled into entity_media (migration 129). Retained for rollback during the sellable_media transition. Will be removed in a future migration.';
comment on table service_offering_image is 'DEPRECATED: Backfilled into entity_media (migration 129). Retained for rollback during the sellable_media transition. Will be removed in a future migration.';
comment on table institutional_offering_image is 'DEPRECATED: Backfilled into entity_media (migration 129). Retained for rollback during the sellable_media transition. Will be removed in a future migration.';
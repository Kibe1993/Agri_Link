-- Migration 154: Add soft-delete support to listing table
-- Adds deleted_at column. Listings are soft-deleted by setting deleted_at
-- instead of hard delete. Queries should filter WHERE deleted_at IS NULL.
-- Reversible: DROP COLUMN deleted_at.

alter table listing
  add column if not exists deleted_at timestamptz;

create index if not exists idx_listing_deleted_at
  on listing (deleted_at)
  where deleted_at is not null;

comment on column listing.deleted_at is
  'Timestamp when the listing was soft-deleted. NULL means the listing is active. Soft-deleted listings are excluded from search and display queries.';

-- Add RLS policy to prevent non-owners from seeing soft-deleted listings
-- (owners can see their own soft-deleted listings for restore purposes)
drop policy if exists "listing_select_excludes_soft_deleted" on listing;
create policy "listing_select_excludes_soft_deleted"
  on listing for select
  to authenticated
  using (
    deleted_at is null
    or seller_profile_id = current_profile_id()
  );
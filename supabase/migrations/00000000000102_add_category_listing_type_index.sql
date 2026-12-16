-- Add index on category.listing_type for filtered queries (produce vs products pages)
-- This index speeds up the search_listings RPC which joins category and filters by listing_type.

create index if not exists idx_category_listing_type
  on public.category (listing_type);

-- Also add a composite index on listing.category_id + category.listing_type
-- for the common join pattern in search_listings.
create index if not exists idx_listing_category_status
  on public.listing (category_id, status, moderation_status);
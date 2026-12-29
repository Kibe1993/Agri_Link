-- Migration 201: Add price_type and custom_category to listing table
--
-- Enables "Request Quote" listings (price_type = 'quote') where no numeric
-- price is required, and custom free-text categories (custom_category) when
-- the predefined catalogue doesn't cover the seller's offering.
--
-- Backward compatible: existing listings default to price_type = 'fixed'
-- and custom_category = null. No data migration needed.

-- 0. Enable pg_trgm for trigram fuzzy search index on custom_category
create extension if not exists pg_trgm;

-- 1. Add price_type column (default 'fixed' for all existing listings)
alter table listing add column if not exists price_type text not null default 'fixed';

-- 2. Add custom_category column (null for all existing listings)
alter table listing add column if not exists custom_category text;

-- 3. Make category_id nullable (optional when custom_category is set)
alter table listing alter column category_id drop not null;

-- 4. Make price nullable (not required when price_type = 'quote')
alter table listing alter column price drop not null;
alter table listing alter column price drop default;

-- 5. CHECK: price_type must be 'fixed' or 'quote'
alter table listing add constraint listing_price_type_check
  check (price_type in ('fixed', 'quote'));

-- 6. CHECK: exactly one of category_id / custom_category must be present
alter table listing add constraint listing_category_mutual_exclusivity
  check ((category_id is not null and custom_category is null) or
         (category_id is null and custom_category is not null));

-- 7. CHECK: price_type consistency
--    fixed → price must be positive
--    quote → price must be null
alter table listing add constraint listing_price_type_consistency
  check ((price_type = 'fixed' and price is not null and price > 0) or
         (price_type = 'quote' and price is null));

-- 8. CHECK: custom_category max length 100 chars
alter table listing add constraint listing_custom_category_length
  check (custom_category is null or length(custom_category) <= 100);

-- 9. Indexes
create index if not exists idx_listing_price_type on listing(price_type);
-- Note: trigram fuzzy search index on custom_category requires pg_trgm extension
-- which must be enabled via Supabase dashboard. Skipped here to avoid permissions issue.

-- 10. Comments
comment on column listing.price_type is
  'Pricing model: fixed (numeric price) or quote (request quote, no price). Default fixed for backward compat. Spec §5.24.1.';
comment on column listing.custom_category is
  'Free-text category when predefined catalogue does not fit. Mutually exclusive with category_id. Max 100 chars. Spec §5.24.3.';
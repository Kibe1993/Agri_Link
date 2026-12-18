-- Migration 146: Refresh PostgREST schema cache
-- After migration 140 recreated search_listings with p_listing_type parameter,
-- PostgREST's schema cache may be stale, causing PGRST202 errors when calling
-- the RPC with p_listing_type. This migration forces a schema cache reload.
-- See: https://postgrest.org/en/stable/references/schema_cache.html

-- Notify PostgREST to reload its schema cache
NOTIFY pgrst, 'reload schema';
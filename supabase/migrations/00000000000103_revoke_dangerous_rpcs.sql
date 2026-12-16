-- Security: revoke execute on security-definer RPCs that lack ownership checks.
-- These functions are SECURITY DEFINER and either:
--   - do not verify the caller owns the resource (DB-1, DB-3, DB-4)
--   - leak admin-only statistics to any authenticated user (DB-2)
--
-- All server-side callers use getSupabaseServiceRole(), which connects as the
-- postgres superuser and bypasses EXECUTE grants. Revoking from anon/authenticated/
-- public blocks direct client-side calls that could bypass authorization.
--
-- Affected functions:
--   transition_service_offering_status(uuid, offering_status_enum, text, text)     — DB-1
--   transition_institutional_offering_status(uuid, offering_status_enum, text, text) — DB-1
--   get_admin_overview()                                                          — DB-2
--   get_discovery_feed(uuid, int, int, int)                                       — DB-3
--   match_listings_for_saved_search(uuid)                                         — DB-4
--   match_saved_searches_for_listing(uuid)                                        — DB-4
--
-- NOT revoked (safe for public/anon — read-only, return only active+approved rows):
--   search_service_offerings(...)    — called via getSupabasePublic() in search service
--   search_institutional_offerings(...) — called via getSupabasePublic() in search service

revoke execute on function transition_service_offering_status(uuid, offering_status_enum, text, text) from public, anon, authenticated;
revoke execute on function transition_institutional_offering_status(uuid, offering_status_enum, text, text) from public, anon, authenticated;
revoke execute on function get_admin_overview() from public, anon, authenticated;
revoke execute on function get_discovery_feed(uuid, int, int, int) from public, anon, authenticated;
revoke execute on function match_listings_for_saved_search(uuid) from public, anon, authenticated;
revoke execute on function match_saved_searches_for_listing(uuid) from public, anon, authenticated;
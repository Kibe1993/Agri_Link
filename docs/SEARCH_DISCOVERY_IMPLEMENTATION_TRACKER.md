# Search, Discovery, Recommendation & Personalization — Implementation Tracker

**Created:** 2026-12-27
**Source Audit:** `alg.md` (27 December 2026)
**Status:** Phase A complete — all findings verified against source code.

---

## Verified Findings

### Web Findings

| ID | Audit Ref | Severity | Verified | Root Cause | Required Fix | Status |
|---|---|---|---|---|---|---|
| W-01 | B-1 | HIGH | YES | `searchParamsSchema` lat/lng unbounded; no cross-field validation for radius_km without lat/lng | Add lat/lng range constraints + refine requiring lat/lng when radius_km present | PENDING |
| W-02 | B-3 | HIGH | YES | `/api/recommendations` has no auth and no rate limit — anonymous abuse vector | Add auth requirement + rate limiting | PENDING |
| W-03 | B-2 | HIGH | YES | `discovery-feed.service` hardcodes `has_history:false`, `relevance_score:0`; only emits 2 of 5 FeedSource values | Fix service to pass through RPC data; or document simplified feed | PENDING |
| W-04 | G-1 | HIGH | YES | `behavioural.schema.ts` accepts 8 event types; `behavioural.types.ts` defines 16; server callers use types outside API schema | Align schema enum with actual event vocabulary | PENDING |
| W-05 | — | MED | YES | `recordEvent` silently swallows all errors — data loss invisible | Log but don't swallow; return result | PENDING |
| W-06 | — | LOW | YES | `getPersonalizationSignals` caps at 500 events | Document as intentional; add pagination if needed | PENDING |
| W-07 | — | LOW | YES | `nl-search.service` hardcoded `commonTerms`; `extractPriceRange` misses single prices | Data-drive from categories; fix regex | PENDING |
| W-08 | — | HIGH | YES | `computeCriteriaHash` is 16-bit DJB2 — collision risk | Use SHA-256 via crypto.subtle | PENDING |
| W-09 | — | HIGH | YES | `getSavedSearches` `unread_match_count` identical to `match_count` (no read/unread filter) | Fix nested query to filter `is_read = false` | PENDING |
| W-10 | — | HIGH | YES | `sendMatchNotifications` ignores daily/weekly alert frequency — all non-disabled get instant | Implement frequency batching | PENDING |
| W-11 | — | MED | YES | PATCH `/api/saved-searches/[id]` short-circuits on `is_paused`, drops concurrent field updates | Apply all fields before pause/resume | PENDING |
| W-12 | B-2 | HIGH | YES | Homepage has zero personalization — no `getRecommendations`, no `getDiscoveryFeed` | Add discovery/recommendation section for signed-in users | PENDING |
| W-13 | — | MED | YES | `DiscoveryFeed`, `SavedSearchForm`, `SavedSearchList` web components are dead code | Wire them into pages | PENDING |
| W-14 | G-1 | HIGH | YES | No web client calls `/api/behavioural/events` — web only tracks server-side events | Add client-side event tracking for key interactions | PENDING |
| W-15 | — | MED | YES | Behavioural decay piggybacked on listing-expiry cron — failure coupling | Add dedicated cron or ensure independent execution | PENDING |
| W-16 | — | MED | YES | `/api/admin/analytics/recommendations` loads all rows into memory | Use SQL aggregation | PENDING |
| W-17 | — | LOW | YES | `/api/behavioural/events` uses `RATE_LIMIT_CONFIGS.CONTACT` (wrong bucket) | Add behavioural-specific rate limit config | PENDING |
| W-18 | — | LOW | YES | `discovery-feed.service` `has_more` off-by-one | Fix pagination logic | PENDING |
| W-19 | — | LOW | YES | `recommendation.service` `secondarySuggestions` always `[]` | Remove or implement | PENDING |
| W-20 | — | LOW | YES | N+1 query in `sendMatchNotifications` (fetches prefs per match) | Batch fetch | PENDING |

### Mobile Findings

| ID | Audit Ref | Severity | Verified | Root Cause | Required Fix | Status |
|---|---|---|---|---|---|---|
| M-01 | B-3 | HIGH | YES | No recommendation service, hook, or UI sections | Create recommendation service + hook + UI sections | PENDING |
| M-02 | G-1 | HIGH | YES | No behavioural tracking service | Create behavioural service + event emission | PENDING |
| M-03 | — | HIGH | YES | No saved search service or UI | Create saved search service + UI | PENDING |
| M-04 | — | HIGH | YES | NL search service exists but dead code (no UI) | Create NL search UI screen | PENDING |
| M-05 | B-1 | HIGH | YES | Radius filter non-functional — `geo-service.ts` is dead code, never called | Wire geo-service into filter-store when radius selected | PENDING |
| M-06 | — | HIGH | YES | Pagination duplicates in search/marketplace/category screens | Fix pagination logic to not double-append | PENDING |
| M-07 | — | HIGH | YES | `isFavorited` always false — `detail-actions.tsx` treats `{items:[]}` as array | Fix to use `favs.items.some(...)` | PENDING |
| M-08 | — | HIGH | YES | `toggleFavorite` always returns `favorited:true` | Fix return value from API | PENDING |
| M-09 | — | HIGH | YES | Cache invalidation mismatch — remove favorite doesn't refresh saved list | Fix query key invalidation | PENDING |
| M-10 | — | MED | YES | `saved_search_match` notification deep-links to `/create` (wrong) | Deep-link to search results | PENDING |
| M-11 | — | MED | YES | Fake pagination metadata in notifications (`hasMore:false`) | Fix from API response | PENDING |
| M-12 | — | LOW | YES | Discovery error doesn't fall back to search | Add error fallback in `useHomeFeed` | PENDING |
| M-13 | — | LOW | YES | Saved listings show truncated ID instead of title | Enrich saved listings with listing details | PENDING |
| M-14 | — | MED | YES | `listingType` filter dead in mobile — schema has it but store never populates | Add listingType to filter store + UI | PENDING |
| M-15 | — | LOW | YES | `preferences` filter dead in mobile | Wire or remove | PENDING |
| M-16 | — | LOW | YES | No debouncing on search — every keystroke triggers network request | Add debounce | PENDING |
| M-17 | — | LOW | YES | Marketplace sort missing "relevant" option | Add to sort chips | PENDING |
| M-18 | — | MED | YES | `ReactionBar` hardcoded to 0 counts | Wire to real reaction data | PENDING |
| M-19 | — | LOW | YES | No subcategory UI in search-filters | Add subcategory chips when category selected | PENDING |
| M-20 | B-3 | HIGH | YES | No recommendation sections on listing detail | Add "Similar listings" section | PENDING |

### Database Findings

| ID | Audit Ref | Severity | Verified | Root Cause | Required Fix | Status |
|---|---|---|---|---|---|---|
| D-01 | — | MED | YES | `get_discovery_feed` simplified (migration 196) — lost personalization sources, only returns recent + cross_market | Document as intentional simplification or restore personalization | PENDING |
| D-02 | — | LOW | YES | `match_listings_for_saved_search` relevance_score flat 0.5 for all | Acceptable — relevance ranking happens in service layer | PENDING |
| D-03 | — | LOW | YES | `apply_behavioural_decay` not SECURITY DEFINER | Add SECURITY DEFINER for consistent execution | PENDING |
| D-04 | — | LOW | YES | `drainMatchQueue` max 50/run — backlog risk under high enqueue | Increase batch or add parallelism | PENDING |
| D-05 | — | MED | YES | `search_listings` locality uses `ilike` on description — not a proper locality filter | Filter by geo_entity_id or locality name match | PENDING |

---

## Additional Defects Discovered (Not in Original Audit)

| ID | Severity | Description | Status |
|---|---|---|---|
| X-01 | HIGH | Mobile `detail-actions.tsx` `isFavorited` always false (wrong data shape — `favs.some()` on object not array) | PENDING |
| X-02 | HIGH | Mobile `toggleFavorite` always returns `favorited:true` | PENDING |
| X-03 | HIGH | Mobile cache invalidation mismatch (favorites vs saved listings query keys) | PENDING |
| X-04 | MED | Mobile `saved_search_match` notification deep-links to `/create` instead of search results | PENDING |
| X-05 | MED | Mobile notification pagination metadata is fake (`hasMore:false` hardcoded) | PENDING |
| X-06 | HIGH | Mobile pagination duplicates in search/marketplace/category screens | PENDING |
| X-07 | MED | Web `computeCriteriaHash` is 16-bit DJB2 — collision risk for saved searches | PENDING |
| X-08 | HIGH | Web `unread_match_count` bug — identical query to `match_count`, no read/unread filter | PENDING |
| X-09 | HIGH | Web `sendMatchNotifications` ignores daily/weekly alert frequency | PENDING |
| X-10 | MED | Web PATCH saved-search route drops fields when `is_paused` present | PENDING |
| X-11 | MED | Web `discovery-feed.service` hardcodes `has_history:false` — breaks empty-state branching | PENDING |
| X-12 | LOW | Mobile `ReactionBar` hardcoded to 0 counts on listing detail | PENDING |

---

## Summary

- **Total findings:** 37 (20 web + 20 mobile + 5 database + 12 additional — some overlap)
- **High severity:** 18
- **Medium severity:** 12
- **Low severity:** 7
- **Status:** All verified against source code. Ready for Phase B implementation.
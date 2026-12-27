# Agrilink Search & Discovery — Web/Mobile Parity Matrix

**Created:** 2026-12-27
**Purpose:** Track feature parity between web and mobile platforms.

---

## Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Implemented and verified |
| ⚠️ | Implemented but partial/needs improvement |
| ❌ | Not implemented |
| N/A | Not applicable for this platform |

---

## Search

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| Text search | ✅ | ✅ | Both use `search_listings` RPC |
| Category filter | ✅ | ✅ | |
| Subcategory filter | ✅ | ✅ | |
| County filter | ✅ | ✅ | |
| Locality filter | ✅ | ✅ | |
| Price range filter | ✅ | ✅ | |
| Seller type filter | ✅ | ✅ | |
| Condition filter | ✅ | ✅ | |
| Radius/geo filter | ✅ | ✅ | Mobile uses geo-service with location permission |
| Attribute filter | ✅ | ⚠️ | Mobile filter-store supports it, UI limited |
| Listing type filter | ✅ | ✅ | |
| Sort: recent | ✅ | ✅ | |
| Sort: price_low | ✅ | ✅ | |
| Sort: price_high | ✅ | ✅ | |
| Sort: relevant | ✅ | ✅ | |
| Sort: featured | ✅ | ✅ | |
| Pagination | ✅ | ✅ | Deduplication fix applied |
| Natural language search | ✅ | ✅ | Mobile UI added (Sparkles toggle) |

## Discovery Feed

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| Home feed | ✅ | ✅ | Web uses getRecentListings, mobile uses discovery feed |
| Signed-out fallback | ✅ | ✅ | Falls back to public search |
| Cross-market suggestions | ✅ | ✅ | Via get_discovery_feed RPC |
| Error fallback | ✅ | ✅ | Mobile falls back to search on discovery error |

## Recommendations

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| 6-signal scoring | ✅ | ✅ | Server-side, shared |
| Category match signal | ✅ | ✅ | Weight: 30 |
| Geographic signal | ✅ | ✅ | Weight: 25 |
| Attribute signal | ✅ | ✅ | Weight: 20 |
| Price signal | ✅ | ✅ | Weight: 10 |
| Freshness signal | ✅ | ✅ | Weight: 10 |
| Seller reliability signal | ✅ | ✅ | Weight: 5 |
| Personalized recommendations | ✅ | ✅ | Signed-in only |
| Explanation text | ✅ | ✅ | "Matches your category · Within budget" |
| Homepage section | ✅ | ✅ | "Recommended for you" |
| Listing detail section | ✅ | ✅ | "Recommended for you" / "Similar listings" |
| Dismiss feedback | ✅ | ✅ | Mobile has "Not interested" button |
| Useful feedback | ✅ | ⚠️ | Mobile hook exists, UI not added |
| Dismissed exclusion | ✅ | ✅ | Server-side via getExcludedListingIds |

## Behavioural Tracking

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| Event recording | ✅ | ✅ | 16 event types |
| listing_viewed | ✅ | ✅ | Server-side (web), client-side (mobile) |
| search_executed | ✅ | ✅ | Via tracker hook |
| filters_selected | ✅ | ✅ | Via tracker hook |
| category_explored | ✅ | ✅ | Via tracker hook |
| listing_saved | ✅ | ✅ | Server-side (favorite.service) |
| recommendation_click | ✅ | ✅ | Via tracker hook |
| recommendation_dismissed | ✅ | ✅ | Via tracker hook |
| listing_liked | ✅ | N/A | Server-side only (reaction.service) |
| comment_posted | ✅ | N/A | Server-side only (comment.service) |
| Impression dedup | ✅ | ✅ | useRef Set in tracker hooks |
| Decay schedule | ✅ | ✅ | Piggybacked on listing-expiry cron |
| Personalization signals | ✅ | ✅ | getPersonalizationSignals → getRecommendations |

## Saved Searches

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| Create | ✅ | ✅ | Mobile "Save" button in search screen |
| List | ✅ | ✅ | useSavedSearches hook |
| Update | ✅ | ✅ | useUpdateSavedSearch hook |
| Delete | ✅ | ✅ | useDeleteSavedSearch hook |
| Pause/resume | ✅ | ✅ | Via updateSavedSearch |
| Match notifications | ✅ | ✅ | Cron-driven, 30-min interval |
| Unread count | ✅ | ✅ | Fixed in Phase B (separate query) |
| SHA-256 dedup hash | ✅ | ✅ | Fixed in Phase B |

## Create Listing

| Feature | Web | Mobile | Notes |
|---------|-----|--------|-------|
| Draft creation | ✅ | ✅ | |
| Attributes collection | ✅ | ⚠️ | Mobile schema accepts, UI not yet built |
| Location selection | ✅ | ⚠️ | Mobile schema accepts, UI not yet built |
| Media upload | ✅ | ✅ | |
| Payment + publish | ✅ | ✅ | Server-side only |
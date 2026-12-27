# API Contract Parity — 27 December 2026

This document tracks the parity between the web API contract and the mobile client expectations. All discrepancies identified in the re-audit have been resolved.

## Verified Parity

### Favorites API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `POST /api/favorites` | Toggle: returns `{ favorited: boolean }` | Expects `{ favorited: boolean }` | ✅ Fixed (L-01) |

**Before:** POST always added favorite and returned `{ favorited: true }`.
**After:** POST checks if already favorited → removes (returns `{ favorited: false }`) or adds (returns `{ favorited: true, favorite }`).

### Profile Listings API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `GET /api/profile/me/listings` | Returns `ListingSummary[]` (bare array) | Expects `ListingSummary[]` | ✅ Fixed (L-09) |

**Before:** Web returned `{ posts: ListingSummary[] }`, mobile expected bare array.
**After:** Web returns bare array `data ?? []`.

### Media Reorder API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `PATCH /api/media/reorder` | PATCH method | Uses `.patch()` | ✅ Fixed (NF-05) |

**Before:** Mobile used `.post()`, web expected PATCH.
**After:** Mobile uses `.patch()`.

### NL Search API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `POST /api/search/natural-language` | Returns `NLInterpretationResult` | Expects `NLInterpretationResult` | ✅ Fixed (NF-04) |

**Before:** Mobile expected `SearchResult` (listings array), but API returns `NLInterpretationResult` (interpreted filters + confidence + ambiguities).
**After:** Mobile correctly handles the two-step flow: interpret → search with filters. Created `interpretedFiltersToSearchParams` helper to map NL filters to search params.

### Saved Search API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `POST /api/saved-searches` | Accepts `geo_entity_id` (UUID) | Sends `geo_entity_id` | ✅ Fixed (NF-06) |
| `GET /api/saved-searches` | Returns `match_count` | Expects `match_count` | ✅ Fixed (L-04) |

**Before:** Mobile sent `county` (UUID) but RPC expected `geo_entity_id`. Mobile used `last_match_count` but web returns `match_count`.
**After:** Mobile sends `geo_entity_id`; uses `match_count`.

### Onboarding API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `POST /api/onboarding/simplified` | Updates profile + Clerk metadata | Navigates to listing-context | ✅ Fixed (NF-02) |
| `POST /api/onboarding/listing-context` | Updates profile + Clerk metadata | Calls API with activities + participation_mode | ✅ Fixed (NF-02) |

**Before:** Web didn't sync `profile_completed`/`first_listing_onboarding_completed` to Clerk metadata. Mobile gate couldn't detect completion. Mobile profile screen skipped listing-context.
**After:** Web syncs both flags to Clerk `publicMetadata`. Mobile gate defaults to `false` for authenticated users. Profile screen navigates to listing-context.

### Media Confirmation API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `POST /api/media/confirm` | Re-verifies file size against `SIZE_LIMITS` | Uploads within size limits | ✅ Fixed (NF-10) |

**Before:** Confirmation trusted the client-claimed size from upload initiation.
**After:** Confirmation checks `confirm.bytes` (actual size from storage provider) against `SIZE_LIMITS[media_type]`.

### Payment Refund API

| Endpoint | Web Contract | Mobile Client | Status |
|----------|-------------|---------------|--------|
| `POST /api/admin/payments/[id]/refund` | Un-publishes listing on refund | N/A (admin only) | ✅ Fixed (NF-11) |

**Before:** Refund marked payment as reversed but listing stayed published.
**After:** Refund transitions listing to `draft` (for listing_fee/credit_bundle) or removes featured flag (for featured_upgrade).

## No Discrepancies Found

The following API contracts were verified and found to be already in parity:

- `GET /api/listings` — search and filter parameters match
- `GET /api/listings/[id]` — listing detail shape matches
- `POST /api/listings` — create listing payload matches
- `PATCH /api/listings/[id]` — update listing payload matches
- `GET /api/categories` — category tree shape matches
- `GET /api/profile/me` — profile shape matches
- `GET /api/notifications` — notification shape matches
- `POST /api/behavioural/events` — event tracking payload matches
# Agrilink Kenya — Filtering & Recommendation Algorithm Audit

**Date:** 2026-12-27
**Scope:** Compare filtering parameters, sorting, recommendation engines, and personalization algorithms between web (Next.js) and mobile (Expo).

---

## Executive Summary

The web has a substantially richer recommendation stack, but ironically **does not use it in the home page UI** — the web home is unpersonalized for all visitors. Mobile actually consumes the discovery feed for signed-in users, making it **more personalized than web** for the home feed. However, mobile has critical gaps: no behavioural event tracking, no saved searches, no NL search UI, and a **radius filter bug** where origin coordinates are never sent.

| Capability | Web | Mobile | Gap |
|---|---|---|---|
| Core search filtering | ✅ Full | ✅ Full (via shared schema) | None |
| Sorting (5 options) | ✅ | ✅ | None |
| `isSupplier` filter | ✅ Post-RPC TS filter | ❌ | Mobile missing |
| `lat`/`lng` origin | ✅ API supports | ❌ Filter store omits | **Bug: radius is no-op** |
| `listingType` in filter UI | ✅ (`family` param) | ❌ Not in filter store | Mobile missing |
| Recommendation scoring engine | ✅ 6-signal weighted | ❌ | Mobile missing |
| `recommend_listings` RPC | ✅ (but no UI consumes) | ❌ | Both have API, neither renders |
| Behavioural event tracking | ✅ Record + decay | ❌ | Mobile contributes no signals |
| Personalization signals | ✅ Category + location affinity | ❌ | Mobile missing |
| Discovery feed (`get_discovery_feed`) | ✅ Service + component | ✅ Home screen | Web component is dead code |
| Discovery feed actually rendered | ❌ Never imported | ✅ Signed-in home | **Mobile ahead** |
| NL search interpretation | ✅ Service + UI | ❌ Service only, no UI | Mobile missing |
| Saved searches | ✅ Full CRUD + matching | ❌ | Mobile missing |
| Recommendation feedback | ✅ Dismiss/useful | ❌ | Mobile missing |

---

## 1. Search Filtering Parameters

### 1.1 Shared Schema (identical on both)

Both `src/schemas/search.schema.ts` and `mobile/src/schemas/search.schema.ts` define the same Zod schema:

```typescript
{
  q: string (max 200),
  listingType: enum("produce", "products"),
  category: uuid,
  subcategory: uuid,
  county: uuid,
  locality: string (max 100),
  minPrice: number,
  maxPrice: number,
  sellerType: enum("individual", "business", "service_provider"),
  condition: enum("new", "used", "refurbished", "not_applicable"),
  sort: enum("recent", "price_low", "price_high", "relevant", "featured"),
  page: int (default 1),
  pageSize: int (max 50, default 20),
  attributes: Record<string, unknown>,
  preferences: Record<string, unknown>,
  radius_km: int (1-500),
  lat: number,
  lng: number,
}
```

### 1.2 Parameter Coverage Matrix

| Parameter | Web API | Web UI (FilterSidebar) | Mobile API | Mobile UI (search-filters) | Gap |
|---|---|---|---|---|---|
| `q` | ✅ | ✅ | ✅ | ✅ | — |
| `category` | ✅ | ✅ | ✅ | ✅ | — |
| `subcategory` | ✅ | ✅ (optgroup) | ✅ | ✅ (implicit) | — |
| `county` | ✅ | ✅ | ✅ | ✅ | — |
| `locality` | ✅ | ✅ | ✅ | ✅ | — |
| `minPrice`/`maxPrice` | ✅ | ✅ | ✅ | ✅ | — |
| `sellerType` | ✅ | ✅ | ✅ | ✅ | — |
| `condition` | ✅ | ✅ | ✅ | ✅ | — |
| `sort` | ✅ | ✅ | ✅ | ✅ | — |
| `attributes` | ✅ | ✅ (dynamic) | ✅ | ✅ (dynamic) | — |
| `radius_km` | ✅ | ❌ no UI | ✅ | ✅ (chips) | Web missing UI |
| `lat`/`lng` | ✅ | ❌ no UI | ✅ schema | ❌ **not sent** | **Bug: mobile radius is no-op** |
| `listingType` | ✅ | ✅ (`family` param) | ✅ schema | ❌ not in filter store | Mobile filter store missing |
| `preferences` | ✅ | ❌ no UI | ✅ schema | ❌ not sent | Neither UI exposes |
| `isSupplier` | ✅ post-RPC | ✅ (checkbox) | ❌ | ❌ | Mobile missing |

### 1.3 Mobile Radius Filter Bug

**File:** `mobile/src/lib/search/filter-store.ts`

The mobile filter store sends `radius_km` but never sets `lat`/`lng`. The `search_listings` RPC checks `p_origin IS NOT NULL` before applying `ST_DWithin`, so the radius filter is silently ignored:

```typescript
// Current (broken):
if (filters.radius_km !== undefined) {
  params.radius_km = filters.radius_km;  // sent
}
// Missing: params.lat / params.lng — p_origin is null in RPC
// Result: ST_DWithin skipped, radius filter is a no-op
```

**Fix required:** Either (a) remove `radius_km` from the mobile filter UI until geolocation is implemented, or (b) add device location via `expo-location` and populate `lat`/`lng` in the filter store.

---

## 2. Sorting Options

**Identical on both sides.** Five sort options, same Zod enum, same UI labels:

| Sort | Description | Both |
|---|---|---|
| `recent` | `created_at DESC` | ✅ |
| `price_low` | `price ASC` | ✅ |
| `price_high` | `price DESC` | ✅ |
| `relevant` | `ts_rank DESC` (FTS relevance) | ✅ |
| `featured` | `is_featured DESC, created_at DESC` | ✅ |

---

## 3. Recommendation Engine

### 3.1 Web: Weighted Scoring Engine (`src/services/recommendation.service.ts`)

The web has a full 6-signal weighted scoring engine:

```typescript
function composeScore(signals, weights, params): number {
  const base =
    weights.category_match * signals.category_match_score +
    weights.geographic_relevance * geoScore(signals.geographic_distance_km, params.radiusKm) +
    weights.attribute_compatibility * signals.attribute_compat_score +
    weights.price_compatibility * signals.price_compat_score +
    weights.listing_freshness * signals.freshness_score +
    weights.seller_reliability * signals.seller_reliability_score;
  return base / 100;
}
```

**Default weights** (DB-configurable via `recommendation_weight` table, admin-audit-logged):

| Signal | Default Weight | Score Range | Description |
|---|---|---|---|
| `category_match` | 30 | 0.0 / 0.5 / 1.0 | Exact=1.0, parent=0.5, none=0.0 |
| `geographic_relevance` | 25 | 0.0–1.0 | `1 - distance/radius` (or /100 if no radius) |
| `attribute_compatibility` | 20 | 0.0–1.0 | Fraction of matching jsonb attributes |
| `price_compatibility` | 10 | 0.0–1.0 | 1.0 in-range, decays linearly out-of-range |
| `listing_freshness` | 10 | 0.0–1.0 | `exp(-epoch(now-created_at) / 1210000)` (~14-day half-life) |
| `seller_reliability` | 5 | 0.2 / 0.4 / 0.8 | Verified=0.8, pending=0.4, other=0.2 |

**Flow:**
1. Get personalization signals (category affinities from behavioural events)
2. Call `recommend_listings` RPC (candidate retrieval, max 200, with 6 pre-computed signals)
3. Load weights from DB (5-min cache)
4. Score all candidates with `composeScore`
5. Sort by score descending
6. Upsert to `recommendation` table for audit
7. Generate explanation strings ("Matches your category · Within 12 km · Verified seller")

### 3.2 Mobile: No Recommendation Engine

Mobile has no equivalent. No `recommendation.service.ts`, no scoring function, no weight loading, no explanation generation. The `/api/recommendations` endpoint exists on the backend but mobile never calls it.

**Note:** The web UI also doesn't call `/api/recommendations` from any page — the recommendation API route exists but is dead code on both platforms.

### 3.3 `recommend_listings` RPC (migration 183)

Returns neutrally-ordered candidates (created_at desc, max 200) with 6 pre-computed signal scores. The service layer is the sole scoring authority (migration 183 fixed hardcoded RPC weights):

```sql
category_match_score:      0.0 / 0.5 (parent) / 1.0 (exact or subcategory)
geographic_distance_km:    ST_Distance / 1000 (null if no origin/geo_point)
attribute_compat_score:    fraction of matching attributes (jsonb containment)
price_compat_score:        1.0 in-range; decays linearly out-of-range
freshness_score:           exp(-epoch(now - created_at) / 1210000)  -- ~14-day half-life
seller_reliability_score:  0.8 verified / 0.4 pending / 0.2 other
```

---

## 4. Discovery Feed

### 4.1 `get_discovery_feed` RPC Algorithm

Two branches based on user history:

**Has history** (behavioural events or active saved searches) — 3-source UNION:
1. `saved_search_match` (rank_order=1, relevance from `saved_search_match.relevance_score`)
2. `category_affinity` (rank_order=2, relevance=0.4, from `behavioural_event` category_ids in last 30 days)
3. `nearby` (rank_order=3, relevance=0.3, same `geo_entity_id` as buyer, last 14 days)

**No history:** recent listings across all categories (last 14 days, relevance=0.1).

Migration 97 added `cross_market` (service offerings) as a separate response key. Ordered by `rank_order, relevance_score desc`.

### 4.2 Web: Discovery Feed Component Exists but Never Rendered

- `src/services/discovery-feed.service.ts` — service exists
- `src/components/discovery-feed.tsx` — `<DiscoveryFeed>` component exists with infinite query, "Load more", explanation strings
- **No page imports `<DiscoveryFeed>`** — it is dead code
- Web home page calls `getRecentListings(8)` → unpersonalized

### 4.3 Mobile: Discovery Feed Used on Home Screen

```typescript
// mobile/src/lib/query/hooks/use-home-feed.ts
if (isSignedIn) {
  const discoveryItems = discoveryQuery.data?.items ?? [];
  if (discoveryItems.length > 0) {
    return { items: discoveryItems, source: "discovery" };  // personalized
  }
  return { items: searchQuery.data?.results ?? [], source: "public" };  // fallback
}
return { items: searchQuery.data?.results ?? [], source: "public" };
```

**Mobile is more personalized than web for the home feed.** However, since mobile has no behavioural event tracking and no saved searches, the discovery feed's `category_affinity` and `saved_search_match` sources are always empty for mobile-only users. In practice, mobile signed-in users get the "no history" recent-listings fallback inside the discovery endpoint.

---

## 5. Behavioural Tracking & Personalization Signals

### 5.1 Web: Full Behavioural Stack

| Component | File | Purpose |
|---|---|---|
| Event recording | `src/services/behavioural.service.ts` | `recordEvent()` inserts into `behavioural_event` |
| Personalization signals | `src/services/behavioural.service.ts` | `getPersonalizationSignals()` — category + location affinities from last 500 events |
| Decay cron | `src/services/behavioural.service.ts` | `apply_behavioural_decay()` — half-life decay + retention purge |
| Negative feedback | `behavioural.service.ts` | `negativeListingIds` from `negative_feedback` / `recommendation_dismissed` |
| Saved search categories | `behavioural.service.ts` | `savedSearchCategoryIds` from `listing_saved` events |

**Event weights:**
- Explicit events (clicks, saves): `EXPLICIT_EVENT_WEIGHT` (higher)
- Inferred events (impressions, scrolls): `INFERRED_EVENT_WEIGHT * decayed_weight` (lower)

### 5.2 Mobile: No Behavioural Tracking

Mobile does not record behavioural events. This means:
- No `behavioural_event` rows are created for mobile user activity
- `getPersonalizationSignals()` returns empty affinities for mobile-only users
- The discovery feed's `category_affinity` source is always empty
- The discovery feed's `nearby` source works only if the user has a `geo_entity_id` in their profile
- The `saved_search_match` source is empty (mobile has no saved searches)

**Impact:** Mobile signed-in users get the discovery feed's "no history" branch (recent listings), making the home feed functionally identical to the signed-out experience.

---

## 6. Natural Language Search

### 6.1 Web: Full NL Search

`src/services/nl-search.service.ts` (247 lines) — regex-based phrase interpreter:

| Extracts | Example | Output |
|---|---|---|
| Age range | "2 to 3 months" | `{ age_min: 2, age_max: 3, age_unit: "month" }` |
| Quantity | "a dozen" | `12` (word-to-number map 1–12, 20, 30, 40, 50, 100) |
| Price range | "5000 to 10000" or "kes 5000-10000" | `{ minPrice, maxPrice }` |
| Weight range | "10 to 20 kg" | `{ minWeight, maxWeight }` |
| Category | "piglets" | Maps to "pigs" category (common-terms map, 0.5 confidence) |
| Geo entity | "Nairobi" | Looks up `geographical_entity` with aliases |
| Intent | "preferably" / "must be" | `search` / `preference` / `hard_constraint` |

Web UI: `<NLSearchInput>` + `<InterpretedFiltersDisplay>` in the search field.

### 6.2 Mobile: Service Wrapper Only

Mobile has `naturalLanguageSearch(query)` in `search.service.ts` and the endpoint registered, but **no screen or hook calls it**. No NL search UI.

---

## 7. Saved Searches

### 7.1 Web: Full Saved Search System

- `src/services/saved-search.service.ts` (306 lines) — full CRUD
- Criteria hash dedup, max-per-buyer limit
- `drainMatchQueue()` processes `saved_search_match_queue` via `match_saved_searches_for_listing` RPC
- Sends notifications on matches
- Cron job: `src/app/api/cron/match-saved-searches/route.ts`
- UI: `<SavedSearchForm>` + `<SavedSearchList>` components

### 7.2 Mobile: No Saved Searches

Mobile has zero saved-search code. No service, no hooks, no UI. This means:
- Mobile users can't save search criteria
- The discovery feed's highest-priority source (`saved_search_match`, rank_order=1) is always empty
- No push notifications for new matching listings

---

## 8. Supabase RPC Functions Summary

| RPC | Purpose | Web | Mobile |
|---|---|---|---|
| `search_listings` | FTS + trigram + filter + sort + paginate | ✅ | ✅ |
| `search_service_offerings` | Service offering search | ✅ | ❌ |
| `search_institutional_offerings` | Institutional offering search | ✅ | ❌ |
| `recommend_listings` | Candidate retrieval + 6 signals | ✅ (no UI) | ❌ |
| `get_discovery_feed` | Personalized feed (3-source union) | ✅ (no UI) | ✅ |
| `apply_behavioural_decay` | Half-life decay + purge | ✅ (cron) | ❌ |
| `match_listings_for_saved_search` | Match single saved search | ✅ | ❌ |
| `match_saved_searches_for_listing` | Match all saved searches for new listing | ✅ (cron) | ❌ |

---

## 9. Home Feed Comparison

| Aspect | Web Home | Mobile Home |
|---|---|---|
| Data source | `getRecentListings(8)` → `search_listings` RPC | `useHomeFeed(1, 10)` |
| Signed-in users | Same recent listings (unpersonalized) | `/api/discovery-feed` → `get_discovery_feed` RPC |
| Signed-out users | Same recent listings | `/api/search?sort=recent` |
| Personalization | None | Discovery feed (but empty for mobile-only users due to no behavioural events) |
| Items shown | 8 | 10 |
| "Personalized" label | Never | When `source === "discovery"` |

**Key finding:** Mobile is architecturally more personalized (calls discovery feed), but functionally equivalent to web (both show recent listings) because mobile doesn't feed behavioural signals into the personalization engine.

---

## 10. Identified Issues & Recommendations

### Bugs

| # | Issue | Severity | Fix |
|---|---|---|---|
| B-1 | Mobile radius filter sends `radius_km` without `lat`/`lng` — silently ignored | **High** | Add `expo-location` geolocation or remove radius from filter UI |
| B-2 | Web `<DiscoveryFeed>` component is dead code (never imported) | Medium | Wire into web home page or delete |
| B-3 | Web `/api/recommendations` endpoint is unused by any UI | Medium | Wire into web or delete |

### Parity Gaps

| # | Gap | Priority | Recommendation |
|---|---|---|---|
| G-1 | Mobile has no behavioural event tracking | **High** | Add `recordEvent()` calls on listing views, searches, saves |
| G-2 | Mobile has no saved searches | Medium | Add saved search CRUD + UI |
| G-3 | Mobile has no NL search UI | Medium | Add NL search input to search screen |
| G-4 | Mobile has no `isSupplier` filter | Low | Add checkbox to filter sheet |
| G-5 | Mobile filter store missing `listingType` | Low | Add to filter store (or rely on dedicated routes) |
| G-6 | Mobile has no recommendation feedback | Low | Add dismiss/useful actions |
| G-7 | Web home is unpersonalized | Medium | Wire `<DiscoveryFeed>` into web home for signed-in users |

### Architectural Notes

- The recommendation engine (`composeScore` + `recommend_listings` RPC) is the most sophisticated algorithm in the system, but **neither platform renders its output in the UI**.
- The discovery feed (`get_discovery_feed` RPC) is simpler but actually used by mobile.
- The web has a full personalization pipeline (behavioural events → signals → scoring → recommendations) but only the first stage (event recording) is active — the scoring and rendering stages are dead code.
- Mobile is missing the first stage (event recording) entirely, so even though it calls the discovery feed, the feed has no signals to work with.
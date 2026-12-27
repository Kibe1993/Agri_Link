# Search, Discovery & Recommendation API Contract

**Created:** 2026-12-27
**Purpose:** Unify discovery feed and recommendation responsibilities across web and mobile.

---

## Overview

Agrilink has **two distinct personalization surfaces**. They serve different
purposes, call different RPCs, and must never be conflated.

| Surface | Purpose | Auth | RPC | When to use |
|---------|---------|------|-----|-------------|
| **Discovery Feed** | Broad exploration — mixed recent + cross-market listings | Optional (signed-in gets personalized sources) | `get_discovery_feed` | Home feed, "explore" tabs |
| **Recommendations** | Scored, explained, personalized listings based on 6 signals | **Required** | `recommend_listings` + `composeScore` | "Recommended for you" sections, "Similar listings" on detail pages |

---

## Discovery Feed

### Endpoint
```
GET /api/discovery-feed?page=1&pageSize=20
```

### Behaviour
- **Signed-out:** Returns recent active listings (public, no auth needed).
- **Signed-in:** Returns personalized feed from `get_discovery_feed` RPC.
  - Sources: recent listings, cross-market suggestions.
  - Falls back to public search if discovery returns 0 items or errors.

### Response Shape
```typescript
{
  items: DiscoveryFeedItem[];  // flat listing-like objects
  has_more: boolean;
  source: "recent" | "cross_market" | ...;
}
```

### Consumers
- **Mobile:** `useHomeFeed` → `useDiscoveryFeed` → home screen feed list.
- **Web:** Not currently used on web homepage (web homepage uses `getRecentListings` directly).

---

## Recommendations

### Endpoint
```
GET /api/recommendations?categoryId=...&excludeListingIds=id1,id2&limit=4
```

### Auth
**Required.** Returns `401` if no session. The `recommend_listings` RPC upserts
into the `recommendation` table keyed by `buyer_profile_id`; anonymous callers
are rejected to prevent abuse of the heavy RPC.

### Scoring Pipeline (6 signals)

| Signal | Weight (default) | Source |
|--------|------------------|--------|
| `category_match` | 30 | `recommend_listings` RPC |
| `geographic_relevance` | 25 | distance from origin / radius |
| `attribute_compatibility` | 20 | attribute overlap |
| `price_compatibility` | 10 | price range fit |
| `listing_freshness` | 10 | days since created |
| `seller_reliability` | 5 | seller verification + rating |

Weights are stored in `recommendation_weight` table (migration 51), cached 5 min,
admin-mutable. Final score = weighted sum / 100, clamped to [0, 1].

### Personalization
When `buyerProfileId` is provided:
1. Fetches personalization signals from `getPersonalizationSignals` (behavioural service).
2. If no `categoryId` specified, uses top category affinity.
3. Fetches dismissed listing IDs from `recommendation_feedback` and excludes them.

### Explanation Generation
Each recommendation includes a human-readable `explanation` string built from
active signals (e.g., "Matches your selected category · Within your budget ·
From a verified seller").

### Response Shape
```typescript
{
  recommendations: Array<{
    listing: RecommendationCandidate;  // flat listing + signals
    relevanceScore: number;            // 0..1
    explanation: string;               // human-readable
  }>;
  secondarySuggestions: [];            // reserved, currently empty
  total: number;
}
```

### Feedback Endpoint
```
POST /api/recommendations/feedback?listingId=...
Body: { feedbackType: "dismissed" | "not_relevant" | "useful" }
```
Dismissed/not_relevant listings are excluded from future recommendations.

### Consumers
- **Web homepage:** "Recommended for you" section (signed-in only, 4 items).
- **Web listing detail:** "Recommended for you" section (signed-in only, 4 items, same category, excludes current listing).
- **Mobile home screen:** "Recommended for you" section (signed-in only, 4 items).
- **Mobile listing detail:** "Similar listings" section (signed-in only, same category, excludes current listing, with explanations).

---

## Signed-Out Fallback

| Surface | Signed-out behaviour |
|---------|---------------------|
| Discovery Feed | Public recent listings (no auth needed) |
| Recommendations | Not shown. Web homepage shows "Featured" + "Recently added". Mobile home shows "Recent Listings". Listing detail pages show "More in this category" (web) / nothing (mobile). |

---

## Responsibilities (Non-Overlapping)

- **Discovery Feed:** "What's new + what's across the market" — broad, unscored, exploration-oriented.
- **Recommendations:** "What's relevant to you" — narrow, scored, explained, personalization-driven.

**Rule:** Never use `get_discovery_feed` for "Recommended for you" sections.
Never use `recommend_listings` for the main home feed. They serve different
user intents (exploration vs. relevance).
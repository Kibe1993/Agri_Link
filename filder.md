# Agrilink Kenya — Security & Reliability Audit
## Filtering · Recommendation · User-Preferred Listings

**Date:** 2026-12-21
**Scope:** `src/services/search.service.ts`, `src/services/recommendation.service.ts`, `src/services/favorite.service.ts`, `src/services/saved-search.service.ts`, `src/services/saved-items.service.ts`, all related RPCs (migrations), API routes, UI components, schemas, and tests.
**Method:** Static review of source + migrations + tests; key claims verified against current tree.

---

## Executive Summary

| System | Security | Reliability | Test Coverage | Overall |
|---|---|---|---|---|
| Filtering | **Good** — ILIKE injection fixed, search path hardened, SECURITY DEFINER gated by explicit soft-delete filter | **Medium** — single RPC is a hot spot; PGRST202/203 fallback exists | **Low** — 1 active unit file, all integration skipped | **B+** |
| Recommendation | **Good** — dangerous RPCs revoked (mig 103), RLS on weights admin-only | **Medium-Low** — dual-weight scoring bug, dead `listing_saved` signal, all tests skipped | **Very Low** — only 1 E2E spec active | **C** |
| User-Preferred / Saved | **Good** — RLS owner-only, `chk_not_self`, rate-limited APIs | **Broken** — no save button UI exists; `saved-items.service.ts` hardcodes `listings: []`; favorite subsystem is dead code | **Zero** — every test skipped | **D** |

**14 findings** (3 High, 5 Medium, 3 Low, 3 Good/Resolved). Remediation proposals in §5.

---

## 1. Filtering System

### 1.1 Architecture
- **RPC `search_listings`** (17 params) is the single search engine. Evolved through 9 migrations; canonical live version = migration 180 (SECURITY DEFINER), patched by 181 (image from `entity_media`) and 182 (subcategory inclusion).
- **Service:** `src/services/search.service.ts:219` `searchListings()` orchestrates the RPC call, enriches with seller from `profile_public` view, maps results.
- **NL parser:** `src/services/nl-search.service.ts` rule-based, stores interpretation in `nl_search_interpretation`.
- **UI:** `src/components/filter-sidebar.tsx` pushes filters to URL via `router.push`; consumed by `/marketplace`, `/produce`, `/products`, `/[category]` pages.
- **API:** `src/app/api/search/route.ts` Zod-validates `searchParamsSchema` then calls service. Rate-limited.
- **Cross-market RPCs:** `search_service_offerings`, `search_institutional_offerings` (migration 96).

### 1.2 Security Findings

| # | Finding | Severity | Status |
|---|---|---|---|
| F-1 | `search_listings` is `SECURITY DEFINER` (mig 180). RLS does not apply inside; the explicit `l.deleted_at IS NULL` filter is the **only** soft-delete gate. Any future join onto a soft-deletable table must be filtered manually. | Medium | Accepted risk — documented |
| F-2 | ILIKE wildcard injection on `p_locality` (`%`, `_`, `\`) — **fixed** in migration 140 via `replace()` escaping. | — | Resolved |
| F-3 | Search path hardened: `set search_path = public, extensions, pg_catalog` (mig 147). Defends against search-path injection. | — | Good |
| F-4 | Old 12/16-param overloads dropped (mig 147) — eliminates PGRST203 ambiguity. | — | Good |
| F-5 | Subcategory inclusion (mig 182) silently changed semantics: callers passing a parent category now receive child-category listings too. UI intent should be verified against the produce/products page expectations. | Low | Review |

### 1.3 Reliability / Traffic

- **Single RPC bottleneck:** every search across the marketplace flows through `search_listings`. No read replica, no result caching, no materialized view. Under load, PostgREST + the CTE (FTS + trigram fallback + PostGIS radius + jsonb attribute containment + subcategory subquery) is CPU-bound. **Mitigation needed:** connection pooler (Supabase Supavisor is on by default), consider `pg_bigm` or a generated `tsvector` column + GIN index for FTS, and add a short TanStack Query cache (currently queries run server-side per request).
- **PGRST202/203 fallback** present in `search.service.ts:246–282` — on schema-cache miss the service re-invokes after a refresh. Good resilience.
- **Pagination clamping** in `search.schema.ts` prevents abusive limit/offset. Good.
- **No rate limit on direct page renders** — only `/api/search` route is rate-limited. Server Components calling `searchListings()` directly (marketplace, produce, products pages) are not rate-limited; a bot hitting `/marketplace?...` bypasses the API rate limit. **Medium risk** under scrape/DoS.

### 1.4 Test Coverage
- **Active:** `tests/unit/search-mapping.test.ts` (212 lines) — covers filter→RPC param mapping, pagination clamping, result mapping, error fallback.
- **Skipped:** `search-all-families`, `search-extended`, `search-service-offerings`, `search-institutional-offerings`, `nl-search.service` — all skipped.
- **Gap:** no end-to-end coverage of attribute filtering, PostGIS radius, subcategory inclusion, or NL parsing. **High risk** for the most-used system.

---

## 2. Recommendation Algorithm

### 2.1 Architecture
- **RPC `recommend_listings`** (mig 53, 164 lines): CTE computes 5 signals per candidate (`category_match_score`, `attribute_compat_score`, `price_compat_score`, `freshness_score`, `seller_reliability_score`), hard-filters by category/attributes/price/geo radius/negative-feedback, orders by **hardcoded weights** (0.3, 0.2, 0.1, 0.1, 0.05) and limits.
- **Service `recommendation.service.ts:91` `getRecommendations()`:** calls RPC, then **re-scores** every candidate with `composeScore()` using DB-loaded weights from `getWeights()`, re-sorts, persists to `recommendation` table.
- **Weights:** `recommendation_weight` table (mig 51), seeded (30, 25, 20, 10, 10, 5 — **6 keys including `geographic_relevance`**). Admin-editable via `/admin/recommendation-weights`, validated sum=100, cached 5 min.
- **Discovery feed:** `get_discovery_feed` RPC (migs 65/69/97/103) — 3 sources (saved-search match, category affinity, nearby) + new-user fallback + cross-market. Revoked from public/anon/authenticated in mig 103.
- **Behavioural signals:** `behavioural_event` table (mig 56); `behavioural.service.ts` derives affinities; `apply_behavioural_decay` RPC applies time decay.
- **Feedback:** `dismissRecommendation()` inserts into `recommendation_feedback`; `getExcludedListingIds()` feeds exclusions back into next recommendation call.

### 2.2 Security Findings

| # | Finding | Severity | Status |
|---|---|---|---|
| R-1 | `get_discovery_feed` was SECURITY DEFINER without ownership check — **revoked** from public/anon/authenticated in mig 103. | — | Resolved |
| R-2 | `recommendation_weight` RLS is admin read/write only (mig 51). Service-role only writer. | — | Good |
| R-3 | `recommendation` table RLS: buyer read own, service_role write, buyer dismiss own (mig 52). | — | Good |
| R-4 | `behavioural_event` RLS: buyer read own, service_role write (mig 56). | — | Good |
| R-5 | `/api/admin/recommendation-weights` PATCH — must verify `is_admin()` server-side (Clerk public metadata) before weight update. **Verify in route handler.** | Medium | Review |

### 2.3 Reliability / Correctness Findings

| # | Finding | Severity | Impact |
|---|---|---|---|
| R-6 | **Dual-weight scoring bug.** RPC orders/limits with hardcoded weights `{0.3, 0.2, 0.1, 0.1, 0.05}` (sum 0.75, 5 signals, **no geographic**). Service then re-scores with DB weights `{30, 25, 20, 10, 10, 5}/100` (6 signals, **includes geographic_relevance=25**). Candidates that score high on geographic proximity can be **cut off by the RPC LIMIT** before the service can rank them. The top-N presented to users is not the true top-N by the configured weights. | **High** | Recommendations systematically under-rank geographically relevant listings; admin weight tuning has no effect on the candidate shortlist. |
| R-7 | **Dead `listing_saved` signal.** The `listing_saved` behavioural event is only recorded by `addFavorite()` in `favorite.service.ts:14`. No UI component calls `addFavorite` (see §3). Therefore `listing_saved` is never recorded, and any personalization signal derived from it (`behavioural.service.ts` category affinity from saves) is permanently zero. | **High** | Recommendation quality degraded; personalization partly non-functional. |
| R-8 | RPC hardcoded weights (sum 0.75) vs DB seed (sum 100) — different scaling. Even if R-6 were fixed by passing weights into the RPC, the current hardcoded values are not normalized. | Medium | Cosmetic once R-6 fixed. |
| R-9 | `recommend_listings` does not accept weights as parameters — admin weight changes only affect the service-side re-score, never the RPC candidate selection. | Medium | Admin tuning is partially ineffective (by design today). |
| R-10 | `RECOMMENDATION_CANDIDATE_LIMIT` env var caps RPC fetch (`search.service.ts:116`). If set lower than `limit + offset`, users see fewer results than requested with no warning. | Low | Ops config risk. |

### 2.4 Traffic / Reliability
- `recommend_listings` CTE is heavier than `search_listings` (signal computation across candidates). No caching. Called per `/api/recommendations` request.
- `getWeights()` caches 5 min — good, avoids repeated `recommendation_weight` reads.
- `recommendation` table insert on every recommendation call (service-role) — write amplification under load. Consider batching or sampling.
- Discovery feed RPC was the source of a prior security revocation; confirm the cron + authenticated caller now invoke it correctly.

### 2.5 Test Coverage
- **Active:** `tests/e2e/cross-market-discovery.spec.ts` only.
- **Skipped:** `recommendation.service.test.ts`, `recommendation-engine.test.ts`, `discovery-feed.service.test.ts`, `discovery-feed.test.ts`, `cross-market-discovery.test.ts`.
- **Gap:** zero coverage of scoring math, weight application, explanation generation, dismissal flow, decay. **Very high risk** given R-6 went undetected.

---

## 3. User-Preferred / Saved Listings

### 3.1 Architecture
Three distinct subsystems exist:

1. **Favorites (listing bookmarks):** `favorite` table (mig 12), RLS owner-only. Service `favorite.service.ts` (add/remove/get/isFavorited/recordListingView/getSavedListings). API `/api/favorites`, `/api/favorites/[listingId]` — rate-limited, auth-required.
2. **Saved sellers:** `saved_seller` table (mig 122), `chk_not_self` check, RLS owner-only. Service `saved-seller.service.ts`. API `/api/profile/[username]/saved/sellers/[sellerId]`.
3. **Saved searches:** `saved_search` + `saved_search_match` + `saved_search_match_queue` tables (migs 60–62, 68). RPCs `match_listings_for_saved_search` (Direction A) and `match_saved_searches_for_listing` (Direction B). Cron `/api/cron/match-saved-searches` drains queue. Service `saved-search.service.ts` (306 lines).

### 3.2 Security Findings

| # | Finding | Severity | Status |
|---|---|---|---|
| S-1 | `favorite` RLS owner-manage, no public read (mig 12). | — | Good |
| S-2 | `saved_seller` `chk_not_self` prevents self-save (mig 122). | — | Good |
| S-3 | Saved-search match RPCs revoked from public/anon/authenticated (mig 103); RLS tightened to service_role only (mig 133). | — | Good |
| S-4 | `saved_search` unique on `(buyer_profile_id, criteria_hash)` prevents duplicate saved searches. | — | Good |
| S-5 | `saved_search_match` unique on `(saved_search_id, listing_id)` prevents duplicate matches. | — | Good |
| S-6 | Cron `/api/cron/match-saved-searches` must auth via `CRON_SECRET` — verify header check present (route is 29 lines). | Low | Review |
| S-7 | `/api/profile/[username]/saved` must verify the requesting user owns `username` before returning saved items — verify ownership check in route. | Low | Review |

### 3.3 Reliability / Correctness Findings

| # | Finding | Severity | Impact |
|---|---|---|---|
| S-8 | **No favorite/save button UI exists.** Grep for `addFavorite\|removeFavorite\|isFavorited\|FavoriteButton\|SaveButton\|useToggleFavorite` in `src/` finds **only** the service + API route references — zero UI consumers. Users cannot save a listing. The `favorite` table is effectively always empty. | **High** | Entire favorite subsystem is dead code; `getSavedListings()` never called. |
| S-9 | **`saved-items.service.ts:32` hardcodes `listings: []`.** Even if favorites existed, the profile Saved page would show zero saved listings. `getSavedListings()` is imported nowhere. | **High** | Profile saved page is broken for listings. |
| S-10 | **`listing_saved` behavioural event dead** (consequence of S-8) — recommendation personalization signal permanently zero. | **High** (cross-system) | See R-7. |
| S-11 | Saved-search matching depends on the cron running. Vercel Hobby allows only 2 crons; if `match-saved-searches` is not one of them, matches stale. Verify `vercel.json`. | Medium | Ops risk. |
| S-12 | `drainMatchQueue` also imported by `/api/cron/listing-expiry` — coupling between expiry and match drainage. If expiry cron fails, match drainage also fails. | Low | Architectural smell. |

### 3.4 Test Coverage
- **Active:** none.
- **Skipped:** `saved-seller.test.ts`, `saved-seller.service.test.ts`, `saved-search.service.test.ts`, `saved-search-matching.test.ts`.
- **Gap:** zero coverage of the entire subsystem. Combined with S-8/S-9, the subsystem is both untested and non-functional from the UI.

---

## 4. Cross-Cutting Observations

- **Rate limiting** is applied to API routes (`/api/search`, `/api/favorites`, `/api/saved-searches`, `/api/recommendations`, `/api/discovery-feed`) but **not** to Server Component direct RPC calls on pages (`/marketplace`, `/produce`, `/products`, `/[category]`). Scrapers hitting page URLs bypass API rate limits.
- **TanStack Query** is used for profile saved items (`useProfileSaved`) but not for search/recommendation results — every page navigation re-fetches server-side. Acceptable for SSR but no client-side cache across navigations.
- **`profile_public` view** is correctly used for seller enrichment in `search.service.ts:128` (post mig 105).
- **Soft-delete filter** is explicit in `search_listings` (mig 180) but **not confirmed** in `recommend_listings` or `get_discovery_feed` — verify these RPCs filter `deleted_at IS NULL` since they are SECURITY DEFINER-equivalent in effect (revoked from public but still service-callable).

---

## 5. Remediation Proposals

### High priority

1. **Fix dual-weight scoring (R-6).** Either (a) pass `p_weights jsonb` into `recommend_listings` and use them in the ORDER BY/LIMIT, or (b) drop the RPC-side ORDER BY weights and have the RPC return all candidates up to `RECOMMENDATION_CANDIDATE_LIMIT` unordered, with the service doing all scoring/sorting. Option (b) is simpler and makes admin weight tuning fully effective. Ensure geographic_relevance is included in RPC candidate selection (currently only a hard radius filter).
2. **Wire favorite UI (S-8, S-9, S-10).** Add a `FavoriteButton` client component on listing cards + listing detail page calling `/api/favorites`. Fix `saved-items.service.ts:32` to call `getSavedListings(session)` and return real listings. This also revives the `listing_saved` behavioural signal for recommendations (R-7).
3. **Add tests** for: search attribute/radius/subcategory filtering; recommendation scoring math (regression for R-6); saved-search matching Direction A and B; favorite add/remove/RLS. Un-skip the existing skipped test shells and implement them.

### Medium priority

4. **Rate-limit Server Component search paths** — move page search through a rate-limited internal helper, or add edge rate limiting via `vercel.json` for `/marketplace`, `/produce`, `/products`.
5. **Verify `recommend_listings` and `get_discovery_feed` filter `deleted_at IS NULL`** explicitly (they predate the SECURITY DEFINER soft-delete fix).
6. **Verify admin-only auth** on `/api/admin/recommendation-weights` PATCH (R-5) and ownership check on `/api/profile/[username]/saved` (S-7).
7. **Confirm `match-saved-searches` cron** is registered in `vercel.json` (S-11).
8. **Decouple `drainMatchQueue`** from the listing-expiry cron (S-12) — give it its own cron or invoke independently.

### Low priority

9. **Verify subcategory inclusion (F-5)** matches UI intent on produce/products pages.
10. **Normalize RPC hardcoded weights** (R-8) — render moot by fix #1.
11. **Document the SECURITY DEFINER soft-delete contract** (F-1) in a comment on `search_listings` so future migrations don't add unfiltered soft-deletable joins.

---

## 6. Verification Status

- Claims F-2, F-3, F-4, R-1, S-1–S-5 verified against migration files in tree.
- Claim S-8 verified: `grep` for `addFavorite|removeFavorite|isFavorited|FavoriteButton|SaveButton|useToggleFavorite` in `src/` returns only service + API route hits — no UI consumer.
- Claim S-9 verified: `src/services/saved-items.service.ts:32` literally `listings: []`.
- Claim R-6 verified: `supabase/migrations/00000000000053_recommend_listings_rpc.sql:150-154` hardcodes `(0.3, 0.2, 0.1, 0.1, 0.05)`; `src/services/recommendation.service.ts:80-88` re-scores with DB weights including `geographic_relevance`.
- Claims marked "Review" (F-5, R-5, S-6, S-7) require reading the specific route handlers — not yet verified in this audit.

---

*End of audit. Findings are point-in-time against the current tree; re-verify after remediation.*
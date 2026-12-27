# Search & Discovery Test Report

**Created:** 2026-12-27
**Phases:** A–F (all complete)

---

## Verification Summary

| Check | Web | Mobile | Status |
|-------|-----|--------|--------|
| TypeScript strict (`tsc --noEmit`) | PASS | PASS (2 pre-existing) | ✅ |
| Next.js build (`next build`) | PASS | N/A | ✅ |
| ESLint | 21 errors (pre-existing) | 18 errors (pre-existing) | ⚠️ |

### Pre-existing Issues (NOT caused by this work)

**Web lint errors:**
- `src/lib/comment-filter-patterns.ts:79` — `require()` import (pre-existing)
- `src/components/simplified-onboarding-form.tsx:66` — React Hook Form `watch()` (pre-existing)
- Various `<img>` warnings (pre-existing)

**Mobile typecheck errors:**
- `src/lib/clerk/onboarding-gate.ts:43` — typed route string (pre-existing)
- `src/lib/device/deep-linking.ts:53` — typed route string (pre-existing)

**Mobile lint errors:**
- Various unused imports in pre-existing service files (pre-existing)

---

## Phase-by-Phase Verification

### Phase A — Discovery
- 37 findings verified against actual source code
- All documented in `docs/SEARCH_DISCOVERY_IMPLEMENTATION_TRACKER.md`

### Phase B — Core Correctness
- Search schema: lat/lng bounds + radius cross-field validation ✅
- Mobile pagination dedup: search + marketplace ✅
- Mobile favorites: isFavorited data shape + toggleFavorite return ✅
- Saved-search service: SHA-256 hash, unread count, N+1 batch, alert frequency ✅
- PATCH saved-search route: no is_paused short-circuit ✅
- Mobile filter-store: listingType, lat, lng fields ✅
- Mobile radius filter: geo-service wired with location permission ✅
- Marketplace sort: "relevant" option ✅
- Recommendations API: auth required ✅
- Behavioural schema: 16 event types aligned with DB enum ✅
- Migration 197: extend behavioural_event_type_enum ✅
- Discovery-feed service: has_history, has_more ✅
- Notification deep-link: saved_search_match → listing ✅
- useHomeFeed error fallback: discovery error → search ✅

### Phase C — Recommendation Activation
- Mobile recommendation service + hooks ✅
- Mobile listing detail "Similar listings" with explanations ✅
- Web RecommendationSection component ✅
- Web homepage "Recommended for you" ✅
- Web listing detail "Recommended for you" ✅
- Mobile home "Recommended for you" ✅
- API contract document ✅

### Phase D — Personalization
- Mobile behavioural service (trackEvent + trackEventVoid) ✅
- Mobile useBehaviouralTracking hook (dedup listing_viewed) ✅
- Web client-side behavioural tracker ✅
- Web useRecommendationFeedback hook ✅
- Web listing detail: server-side listing_viewed tracking ✅
- Mobile listing detail: client-side listing_viewed tracking ✅
- Mobile home: "Not interested" dismiss button ✅

### Phase E — Feature Parity
- Create wizard: location_id + attributes in schema + buildDraftInput ✅
- Mobile saved search types + service + hooks ✅
- Mobile NL search UI (Sparkles toggle) ✅
- Mobile "Save search" button ✅

### Phase F — Quality
- Lint run (pre-existing issues only) ✅
- Parity matrix created ✅
- API contract document created ✅
- Test report created ✅

---

## Migration Applied

| Migration | Description | Status |
|-----------|-------------|--------|
| 197 | Extend behavioural_event_type_enum (4 new types) | Created |

---

## Files Created

### Web
- `src/components/recommendations/recommendation-section.tsx`
- `src/components/recommendations/recommendation-section.module.css`
- `src/lib/behavioural-tracker.ts`
- `src/lib/hooks/use-recommendation-feedback.ts`

### Mobile
- `mobile/src/services/recommendation.service.ts`
- `mobile/src/lib/query/hooks/use-recommendations.ts`
- `mobile/src/services/behavioural.service.ts`
- `mobile/src/lib/query/hooks/use-behavioural-tracking.ts`
- `mobile/src/types/saved-search.types.ts`
- `mobile/src/services/saved-search.service.ts`
- `mobile/src/lib/query/hooks/use-saved-searches.ts`

### Database
- `supabase/migrations/00000000000197_extend_behavioural_event_enum.sql`

### Documentation
- `docs/SEARCH_DISCOVERY_IMPLEMENTATION_TRACKER.md`
- `docs/SEARCH_DISCOVERY_API_CONTRACT.md`
- `docs/AGRILINK_SEARCH_DISCOVERY_PARITY_MATRIX.md`
- `docs/SEARCH_DISCOVERY_TEST_REPORT.md`

---

## Known Gaps (Future Work)

1. **Mobile attribute collection UI** — Schema accepts attributes in create wizard, but no category-specific attribute picker UI exists yet.
2. **Mobile location picker UI** — Schema accepts location_id, but no location picker UI exists in create wizard.
3. **Mobile saved searches list screen** — Service + hooks exist, but no dedicated saved searches list screen.
4. **Web recommendation feedback UI** — Hook exists, but no dismiss button in web RecommendationSection.
5. **Pre-existing lint errors** — 21 web + 18 mobile errors from existing code, not introduced by this work.
6. **Pre-existing mobile typecheck errors** — 2 errors in onboarding-gate.ts and deep-linking.ts from typed route strings.
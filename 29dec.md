# 29 December 2026 — Daily Work Log

## What We Did

### 1. Database Migrations (Applied to Production)

**Migration 206** — `search_listings` RPC now returns `images` JSON array (up to 4 image URLs) for card carousels.

**Migration 207** — `search_listings` RPC now returns `seller_name` (coalesce of `business_profile.business_name` and `profile.full_name`), `seller_avatar_url`, and `description`. Added `LEFT JOIN business_profile bp ON bp.profile_id = p.id`.

Both migrations applied to production. `NOTIFY pgrst 'reload schema'` run to refresh PostgREST schema cache.

### 2. Type Updates

- **Web `ListingSummary`** (`src/types/search.types.ts`): Added `description`, `seller_name`, `seller_avatar_url`, `images`
- **Mobile `ListingSummary`** (`mobile/src/types/search.types.ts`): Same fields added
- **Mobile `DiscoveryFeedItem`** (`mobile/src/types/discovery-feed.types.ts`): Added `images`, `description`, `seller_name`, `seller_avatar_url` as optional fields

### 3. Search Service Updates

- `SearchListingsRpcResult` type updated with new fields
- `processSearchResult` maps new fields from RPC output
- `mapToListingSummaries` includes `description`, `seller_name`, `seller_avatar_url`
- `RawListingRow` and `listingSummarySelect` updated to select `seller.full_name`, `seller.profile_image_url`, and `description`

### 4. Typecheck Error Fixes (6 locations)

Fixed all locations that construct `ListingSummary` objects without the new required fields:
- `src/components/recommendations/recommendation-section.tsx` — `candidateToListingSummary`
- `src/services/favorite.service.ts` — saved listings mapping
- `src/services/supplier.service.ts` — supplier products mapping
- `tests/unit/services/saved-items.service.test.ts` — two test fixtures
- `mobile/src/app/(tabs)/index.tsx` — recommendations construction
- `mobile/src/app/listing/[id].tsx` — similar listings construction

### 5. Relative Time Formatting Utility

Created `src/lib/format-time.ts` and `mobile/src/lib/format-time.ts` — `formatRelativeTime()` function that converts ISO timestamps to human-readable relative time ("just now", "5m ago", "3h ago", "2d ago", "1w ago", "3mo ago", "1y ago").

### 6. TruncatedText Component (Web)

Created `src/components/cards/truncated-text.tsx` — a client component that renders description text capped at 2 lines with CSS `-webkit-line-clamp`. Uses a ref + `useEffect` to measure `scrollHeight > clientHeight` and only shows the "See more" link when the text actually overflows. This avoids showing "See more" for short descriptions.

### 7. CardActions Component (Web)

Created `src/components/cards/card-actions.tsx` — interaction bar with four buttons:
- **Like** (Heart) — toggles favorite via `/api/favorites` with TanStack Query mutation
- **Comment** (MessageCircle) — navigates to `/listings/{slug}#comments`
- **Share** (Share2) — uses `navigator.share` with clipboard fallback
- **Dislike** (ThumbsDown) — visual toggle (no backend yet)

### 8. CardShell Restructure (Web)

Restructured `src/components/cards/card-shell.tsx` from image-at-top layout to Facebook-post-style layout:
- **Header** (poster info + price) at top — wrapped in `<Link>` to detail page
- **Content** (title + description) below header — same `<Link>`
- **Image** in the middle — separate `<Link>` to detail page, with carousel support
- **Footer** (location + interactions) at bottom — outside the link, has its own click handlers

Carousel preserved with scroll-snap, dot indicators, and hover zoom effect.

### 9. ProduceCard / ProductsCard Redesign (Web)

Both cards now use the Facebook-post-style layout:

```
┌──────────────────────────────────────────┐
│ 👤 Seller name              KES 500     │  ← avatar+name left, price right (small)
│ 2h ago                                   │  ← date below author (left, tiny)
├──────────────────────────────────────────┤
│ Title                                    │
│ Description (2 lines, "See more" only    │
│   if text overflows)                     │
├──────────────────────────────────────────┤
│                IMAGE                     │  ← clickable, carousel for multiple
├──────────────────────────────────────────┤
│ 📍 Location    ❤️  💬  ↗️  👎          │  ← location + interactions
└──────────────────────────────────────────┘
```

Key details:
- Avatar: 28px circular, seller image or initial placeholder
- Seller name: 12px bold, truncated with ellipsis
- Date: 10px, relative time format ("2h ago")
- Price: 12px bold primary color, on the right
- Title: body font, 2-line clamp
- Description: metadata font, 2-line clamp, "See more" only if overflows
- Location: with MapPin icon, in footer left
- Interactions: like/comment/share/dislike, in footer right

### 10. Mobile ListingCard Redesign

Rewrote `mobile/src/components/composite/listing-card.tsx` to match the same Facebook-post-style layout:
- Header: avatar + seller name (left) + price (right), date below name
- Content: title + description (2 lines, "See more" if >100 chars heuristic)
- Image: carousel with scroll-snap, dot indicators, preview modal (lightbox)
- Footer: location with MapPin (left) + interaction buttons (right)
- Interactions: Heart (favorite), MessageCircle (comment → navigate), Share2 (Share API), ThumbsDown (visual toggle)

### 11. /services Page Filtering Bug Fix

**Bug:** A produce listing ("Super Napier on Sale") was appearing on the `/services` page. Root cause: `src/app/(public)/services/page.tsx` was calling `searchListings()` without passing `listingType: "services"`. Unlike `/produce` and `/products` which both filter correctly, `/services` was returning ALL listings regardless of category type.

**Fix:** Added `listingType: "services"` to the `searchListings` call (one line). Commit `52fe4d5`.

**Architecture note:** `listing_type` lives on the `category` table (migration 101), not the `listing` table. The `search_listings` RPC derives it via a join (`c.listing_type = p_listing_type`). The creation flow is fine — the listing's category determines its type. The bug was purely that `/services` wasn't requesting the filter.

### 12. Verification

- Web typecheck (`npx tsc --noEmit`): ✅ PASS
- Mobile typecheck: ✅ PASS
- Web build (`npm run build`): ✅ PASS
- Android APK build (`gradlew assembleRelease`): ✅ PASS (132 MB)

---

## What We Missed

1. **"See more" on mobile uses character heuristic** — The web uses accurate ref-based overflow measurement (`scrollHeight > clientHeight`), but mobile uses a `description.length > 100` heuristic. This is imperfect — very wide characters or narrow screens could misjudge. A proper fix would use `onTextLayout` to count rendered lines, but this causes a render flash. Acceptable for now.

2. **Dislike has no backend** — The ThumbsDown button is a visual toggle only. There is no API endpoint, database table, or persistence for dislikes. This is a placeholder for future implementation.

3. **Comment count not shown** — The comment button navigates to the detail page but doesn't display a comment count on the card. The `search_listings` RPC doesn't return comment counts. Adding this would require another RPC column join.

4. **Like/favorite count not shown** — Same as comments — the heart button toggles favorite state but doesn't show how many people liked/saved the listing.

5. **ServiceCard and InstitutionalOfferingCard not redesigned** — These cards still use the old CardShell layout (content → image). They don't have seller info or the Facebook-post layout. They work correctly but look different from ProduceCard/ProductsCard.

6. **No image lightbox on web** — Clicking the image on web navigates to the detail page. Mobile has a full-screen preview modal (lightbox). Web could benefit from a similar lightbox for quick image viewing without leaving the marketplace.

7. **Avatar images not optimized** — Seller avatar uses `next/image` with `width=28 height=28` but no explicit Cloudinary transform for thumbnail sizing. Could benefit from `getThumbnailUrl` transform like mobile uses.

8. **No skeleton/loading state** — Cards don't show skeleton placeholders while data loads. The carousel images load with `loading="lazy"` but there's no shimmer effect.

9. **Web build was not fully verified end-to-end** — The build succeeded but we didn't run the dev server and visually inspect the cards in the browser. The layout was designed based on the user's description and screenshots, but hasn't been confirmed in a running browser.

10. **No tests for new components** — `TruncatedText`, `CardActions` (with new icons), and `formatRelativeTime` have no unit tests. The existing test suite was not run.

---

## What We Will Do Tomorrow

**Focus: UI polish to make both apps feel premium.**

### Priority 1: Visual Inspection & Fixes
- Run `npm run dev` and visually inspect the new card layout on web
- Take screenshots of produce marketplace, products marketplace, homepage
- Fix any visual issues (spacing, alignment, font sizes, colors)
- Verify mobile card layout on Android emulator or device

### Priority 2: Premium UI Polish
- **Card hover effects** — subtle shadow lift, image zoom, smooth transitions
- **Skeleton loading states** — shimmer placeholders for cards while data loads
- **Avatar fallback styling** — better gradient/colored initial circles
- **Empty state design** — premium empty states with illustrations for no results
- **Card consistency** — redesign ServiceCard and InstitutionalOfferingCard to match the new card style
- **Typography audit** — ensure consistent font sizes, weights, line heights across all cards
- **Color audit** — verify all colors use design tokens, no hardcoded values
- **Spacing audit** — consistent padding/margins using spacing tokens

### Priority 3: Mobile UI Polish
- Verify mobile card layout on device
- Smooth animations for card press states (Pressable feedback)
- Image carousel swipe gestures feel natural
- Preview modal (lightbox) animation transitions
- Pull-to-refresh on marketplace feeds
- Sticky filter/sort bar on scroll

### Priority 4: Desktop Excellence
- Two-tier navbar with proper dropdown menus
- 80% width container for marketplace pages
- Grid layout optimization (3-4 columns on desktop, 2 on tablet, 1 on mobile)
- Hover states for all interactive elements
- Keyboard navigation support

### Priority 5: Cross-Page Consistency
- Detail page should match the card's visual language
- Smooth transition from card click to detail page
- Consistent header/footer styling across all pages
- Breadcrumb navigation on detail pages

### Priority 6: Performance
- Image lazy loading with blur-up placeholder
- Carousel preload adjacent images
- Virtualized lists for large marketplaces
- Bundle size audit (are card components tree-shaken?)
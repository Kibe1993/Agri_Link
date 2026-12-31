# Image Optimization — Progress Log

> **Date:** 2026-12-31
> **Status:** 🔴 TOTALLY INCOMPLETE
> **Scope:** Web + Mobile (Agrilink Kenya)

---

## Summary

Multiple image-rendering approaches were attempted today to fix listing image
presentation. **None of them are confirmed working or accepted by the user.**
The work is **totally incomplete** and requires further iteration.

---

## Timeline of Attempts

### Attempt 1 — Web TwoLayerImage (blurred background + sharp foreground)

**Approach:** Two `next/image` layers — blurred background with `cover` + dim
overlay, sharp foreground with `contain`. CSS Modules only.

| Parameter | Initial | Adjusted |
|---|---|---|
| Blur radius | 30px | 50px |
| Dim overlay (light) | 0.10 | 0.35 |
| Dim overlay (dark) | 0.15 | 0.40 |
| Background scale | 1.1 | 1.5 |

**Files created:**
- `src/components/two-layer-image.tsx`
- `src/components/two-layer-image.module.css`
- Tokens in `src/styles/tokens.css`

**Files modified:**
- `src/components/cards/card-shell.tsx`
- `src/components/media-gallery.tsx`
- `src/app/(public)/listings/[slug]/page.tsx` (added `initialMedia` prop)

**Result:** ❌ REJECTED — User said "made everything worse." Blur looked like a
separate image, not proportional (left thick, right narrow), web image display
"still way off."

**Action:** All web changes rolled back via `git checkout`. New files deleted.
`initialMedia` prop removed from listing detail page. Promise.all parallelization
kept (performance optimization, not rendering).

---

### Attempt 2 — Mobile TwoLayerImage (blurred background)

**Approach:** Same as web — `expo-image` with `contentFit="cover"` blurred
background + `contentFit="contain"` sharp foreground.

| Parameter | Initial | Adjusted |
|---|---|---|
| Blur radius | 30 | 50 |
| Dim overlay (light) | 0.10 | 0.35 |
| Dim overlay (dark) | 0.15 | 0.40 |
| Background scale | none | 1.2 |

**Files modified:**
- `mobile/src/styles/tokens.ts` (blur/dim tokens)
- `mobile/src/components/composite/two-layer-image.tsx` (scale transform)

**Result:** ⚠️ User feedback was about web, not mobile. Mobile was not explicitly
rejected, but the approach was superseded by Attempt 3.

---

### Attempt 3 — Mobile Adaptive Image (contain, no blur, dynamic height)

**Approach:** Show the complete image without cropping. Container height
computed from image's natural aspect ratio. `contentFit="contain"`. No blurred
background. Used `calculateAdaptiveImageSize` pure function + `aspectRatioCache`.

**Files created:**
- `mobile/src/lib/image/adaptive-image-size.ts` — `calculateAdaptiveImageSize()`
- `mobile/src/components/composite/adaptive-image.tsx` — `AdaptiveImage` component

**Files modified:**
- `mobile/src/components/composite/full-screen-image-viewer.tsx` — replaced
  `TwoLayerImage` with `expo-image` `contentFit="contain"`, replaced
  `aspectRatioCache.getHeight()` with `calculateAdaptiveImageSize()`, added
  `loadedDims` state for immediate height update on first load.
- `mobile/src/components/composite/listing-media-gallery.tsx` — removed fixed
  `height: SCREEN_WIDTH * 0.75` from `mainArea` (dynamic height for images).

**Result:** ⚠️ Built and typechecked, but user provided a new spec saying this
approach is wrong — tall images make cards excessively long, `contain` leaves
large empty/dark areas. Superseded by Attempt 4.

---

### Attempt 4 — Mobile Feed Image (cover, fixed 4:5 container) — CURRENT STATE

**Approach:** Fixed-aspect-ratio container (4:5 portrait) with `contentFit="cover"`
for controlled cropping. Consistent card height regardless of image dimensions.
No letterboxing, no blurred backgrounds. Original photo preserved — clicking
opens full-screen galeria viewer showing complete uncropped image.

**Files modified (from Attempt 3):**
- `mobile/src/lib/image/adaptive-image-size.ts` — replaced
  `calculateAdaptiveImageSize` with `calculateFeedImageSize` (simpler: no
  original dimensions needed, no fallback logic, no cache integration).
- `mobile/src/components/composite/adaptive-image.tsx` — renamed to `FeedImage`,
  uses `contentFit="cover"` instead of `"contain"`, no `onLoad` dimension
  caching, no `aspectRatioCache`, no `loadedDims` state.
- `mobile/src/components/composite/full-screen-image-viewer.tsx` — uses
  `calculateFeedImageSize` with `targetAspectRatio: 4/5`, `contentFit="cover"`,
  removed `loadedDims` state, removed `handleDimensions` callback, removed
  `aspectRatioCache` import.
- `mobile/src/components/composite/listing-media-gallery.tsx` — same as Attempt 3
  (dynamic `mainArea` height).

**Result:** ⏳ Built and typechecked. APK rebuilt (133 MB). **NOT YET TESTED by
the user.** This is the current state on disk.

---

## Current State on Disk

### Mobile (current — Attempt 4)

| File | State |
|---|---|
| `mobile/src/lib/image/adaptive-image-size.ts` | `calculateFeedImageSize()` — fixed container from target aspect ratio |
| `mobile/src/components/composite/adaptive-image.tsx` | `FeedImage` component — `cover` + fixed 4:5 container |
| `mobile/src/components/composite/full-screen-image-viewer.tsx` | Uses `calculateFeedImageSize` + `contentFit="cover"` + 4:5 container |
| `mobile/src/components/composite/listing-media-gallery.tsx` | Dynamic `mainArea` height (no fixed `SCREEN_WIDTH * 0.75`) |
| `mobile/src/components/composite/two-layer-image.tsx` | Still exists but no longer imported by anything |
| `mobile/src/styles/tokens.ts` | `imageBlurRadius` and `imageDimOverlay` tokens still exist but unused |
| `mobile/src/lib/image/aspect-ratio-cache.ts` | Still exists but no longer used by feed rendering |

### Web (rolled back to original)

| File | State |
|---|---|
| `src/components/cards/card-shell.tsx` | Original `next/image` with `object-fit: cover` |
| `src/components/media-gallery.tsx` | Original `next/image` |
| `src/styles/tokens.css` | No image blur/dim tokens |
| `src/components/two-layer-image.tsx` | Deleted |
| `src/components/two-layer-image.module.css` | Deleted |

### Documentation

| File | State |
|---|---|
| `image.md` | Rollback log for current mobile feed image approach (Attempt 4) |
| `imageoptimization.md` | This file — overall progress log |

---

## What Is NOT Done

1. **User has not tested Attempt 4 (feed image with 4:5 cover).** The APK was
   built but not installed or verified.

2. **Web image rendering is untouched.** All web TwoLayerImage changes were rolled
   back. Web still uses original `next/image` with `object-fit: cover`. No web
   adaptive/feed image component exists.

3. **No testing has been done** with real photographs of different aspect ratios
   (tall portrait, landscape, square, wide, extremely tall).

4. **The 4:5 aspect ratio is unvalidated.** The spec recommended it as a starting
   point, but it has not been tested with real Agrilink listing photos.

5. **`two-layer-image.tsx` is orphaned** — still exists on mobile but no longer
   imported. Should be deleted if the feed image approach is accepted.

6. **`aspect-ratio-cache.ts` is orphaned** — still exists but no longer used by
   feed rendering. Should be cleaned up.

7. **`tokens.ts` blur/dim tokens are dead** — `imageBlurRadius` and
   `imageDimOverlay` still exist but are unused. Should be removed.

8. **No screenshots comparing before/after** have been captured.

9. **No performance testing** in scrolling feeds with many images.

10. **The `AdaptiveImage` component name is misleading** — the file is called
    `adaptive-image.tsx` but exports `FeedImage`. Should be renamed for clarity.

---

## Specs Considered

1. **Adaptive Image Rendering** (first spec) — show complete image, no cropping,
   `contain`, dynamic container height. → Attempt 3. Superseded.

2. **Fix Disproportionate Listing Images** (second spec) — fixed 4:5 container,
   `cover`, controlled cropping, no letterboxing, no blurred backgrounds. →
   Attempt 4. Current state, untested.

---

## Next Steps

1. User installs APK and tests Attempt 4 with real photos.
2. If 4:5 is wrong, adjust `targetAspectRatio` in `full-screen-image-viewer.tsx`.
3. If approach is accepted, clean up orphaned files (`two-layer-image.tsx`,
   `aspect-ratio-cache.ts`, dead tokens).
4. Implement web equivalent if mobile approach is accepted.
5. Capture before/after screenshots.
6. Test in scrolling feeds for performance.
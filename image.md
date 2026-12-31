# Feed Image Rendering — Implementation Log

> **Purpose:** Complete record of all changes made for the feed image presentation
> feature. If we decide to roll back, follow the "Rollback" section at the bottom.
>
> **Date:** 2026-12-31
> **Scope:** Mobile only (web deferred)
> **Approach:** Fixed 4:5 portrait container + `cover` (controlled cropping)

## What changed

Replaced the `TwoLayerImage` (blurred background + sharp foreground) and the
adaptive `contain`-based rendering with a **fixed-aspect-ratio feed container**
using `cover` for controlled cropping.

The feed image container is always 4:5 (width:height) regardless of the image's
natural dimensions. This produces a consistent visual rhythm in listing feeds —
tall images no longer make cards excessively long, and short images no longer
leave large empty areas.

The original photograph is preserved — clicking opens the full-screen galeria
viewer which shows the complete uncropped image.

## Files created (NEW)

| File | Purpose |
|---|---|
| `mobile/src/lib/image/adaptive-image-size.ts` | Pure sizing utility — `calculateFeedImageSize()` function. Computes fixed container from target aspect ratio. No React, no network, no side effects. |
| `mobile/src/components/composite/adaptive-image.tsx` | Reusable `FeedImage` component using `expo-image` with `contentFit="cover"` in a fixed-aspect container. |

## Files modified

### `mobile/src/components/composite/full-screen-image-viewer.tsx`

**What changed:**
1. Removed `TwoLayerImage` import.
2. Removed `aspectRatioCache` import (no longer needed — container is fixed).
3. Removed `useState` import and `loadedDims` state.
4. Replaced `calculateAdaptiveImageSize` import with `calculateFeedImageSize`.
5. Replaced dynamic container height computation with `calculateFeedImageSize({ availableWidth: width, targetAspectRatio: 4/5, maxHeight: SCREEN_WIDTH * 1.2 })`.
6. Removed `handleDimensions` callback (not needed — no dimension caching).
7. Changed `contentFit="contain"` to `contentFit="cover"` — controlled cropping fills the container.
8. Removed `onLoad` callback (not needed — container is fixed).
9. Updated JSDoc comment.

**Before:** `TwoLayerImage` with blurred background + `contain` foreground. Container height computed from image's natural aspect ratio (dynamic, could be very tall).
**After:** Single `expo-image` with `contentFit="cover"` in a fixed 4:5 container. Consistent card height regardless of image dimensions.

### `mobile/src/components/composite/listing-media-gallery.tsx`

**What changed:**
1. Removed `height: SCREEN_WIDTH * 0.75` from the `mainArea` style.

**Before:** Fixed 4:3 container (`SCREEN_WIDTH * 0.75`) for all media types.
**After:** Dynamic height — `FullScreenImageViewer` computes its own 4:5 container. Videos and documents still use `mainImageStyle` with fixed height.

## Files NOT modified (deliberately left unchanged)

| File | Reason |
|---|---|
| `mobile/src/components/composite/two-layer-image.tsx` | Kept for reference, no longer imported. Can be deleted later. |
| `mobile/src/components/composite/media-thumbnail-grid.tsx` | Thumbnails use `contentFit="cover"` with fixed 64×64 — correct for thumbnails. |
| `mobile/src/components/composite/listing-card.tsx` | No direct image rendering — delegates to `FullScreenImageViewer`. |
| `mobile/src/app/listing/[id].tsx` | No direct image rendering — delegates to `ListingMediaGallery`. |
| `mobile/src/lib/image/aspect-ratio-cache.ts` | No longer used by feed rendering. Kept for potential future use. |
| `mobile/src/styles/tokens.ts` | `imageBlurRadius` and `imageDimOverlay` tokens still exist but unused. Can be removed later. |

## How it works

### Sizing logic (`calculateFeedImageSize`)

```
aspectRatio = targetAspectRatio (default 4/5 = 0.8)
height = availableWidth / aspectRatio    // e.g. 360 / 0.8 = 450

if (height > maxHeight):
    height = maxHeight
    width = maxHeight * aspectRatio
else:
    width = availableWidth
```

- Container is always the same size for a given `availableWidth`.
- Image dimensions are NOT needed — container is fixed.
- Never distorts the image (`cover` preserves aspect ratio, crops excess).
- Returns `null` for invalid `availableWidth`.

### Rendering

- `contentFit="cover"` — image fills the container, cropping excess content.
- `contentPosition="center"` — crops symmetrically (configurable).
- No `onLoad` dimension caching needed.
- No `aspectRatioCache` needed.
- No `loadedDims` state needed.

### Example outputs (availableWidth = 360)

| `targetAspectRatio` | Container size | Visual |
|---:|---|---|
| 4/5 (default) | 360 × 450 | Portrait feed — tall enough to show subject, not excessive |
| 1 (square) | 360 × 360 | Square feed |
| 4/3 | 360 × 270 | Landscape feed |
| 16/9 | 360 × 202.5 | Wide feed |

### How different image shapes are handled

| Image shape | Behavior |
|---|---|
| Tall portrait (900×1200) | Container is 360×450, `cover` crops top/bottom. Card stays consistent height. |
| Landscape (1200×900) | Container is 360×450, `cover` crops left/right. Subject remains visible. |
| Square (1000×1000) | Container is 360×450, `cover` crops top/bottom slightly. |
| Extremely tall (900×3000) | Container is 360×450, `cover` crops significantly. Full image available on tap. |
| Wide panorama (3000×900) | Container is 360×450, `cover` crops sides significantly. Full image available on tap. |

### Original photograph preservation

The feed crop is **presentation only**. Clicking the image opens the galeria
full-screen viewer which shows the **complete original** 1080px image with
pinch-to-zoom, pan, and swipe between photos. No original files are modified.

## Rollback instructions

To roll back all changes:

### 1. Delete new files

```
mobile/src/lib/image/adaptive-image-size.ts
mobile/src/components/composite/adaptive-image.tsx
```

### 2. Restore `full-screen-image-viewer.tsx`

Revert to using `TwoLayerImage` and `aspectRatioCache.getHeight()`:

- **Imports:** Restore `import { TwoLayerImage } from "@/components/composite/two-layer-image";`, `import { aspectRatioCache } from "@/lib/image/aspect-ratio-cache";`, and `useState`.
- **State:** Add back `const [loadedDims, setLoadedDims] = useState<{ w: number; h: number } | null>(null);`.
- **Container height:** Restore `aspectRatioCache.getHeight()` computation.
- **handleDimensions:** Restore the callback with `aspectRatioCache.set()` and `setLoadedDims()`.
- **Render:** Restore `<TwoLayerImage>` with `contentFit="contain"` and `onLoad`.

### 3. Restore `listing-media-gallery.tsx`

Add back `height: SCREEN_WIDTH * 0.75` to the `mainArea` style.

### 4. Verify

Run `npm run typecheck` in `mobile/` to confirm no broken imports.
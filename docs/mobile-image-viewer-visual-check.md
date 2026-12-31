# Mobile Image Viewer — Visual Testing Checklist

**Build under test:**
- APK: `mobile/android/app/build/outputs/apk/release/app-release.apk` (138.9 MB)
- Build date: 2026-12-31
- Workstream: spec §10 — Mobile Image Viewer Bug Fix and Blurred-Background Rendering

**Device/emulator:** _To be filled by verifier_

## Implementation summary

### Files created
1. `mobile/src/components/composite/two-layer-image.tsx` — TwoLayerImage composite (blurred bg + sharp fg)
2. `mobile/src/lib/image/aspect-ratio-cache.ts` — URL-keyed aspect-ratio cache
3. `mobile/src/lib/image/aspect-ratio-cache.test.ts` — Unit tests

### Files modified
4. `mobile/src/styles/tokens.ts` — Added `imageBlurRadius: 22` + `imageDimOverlay` to both themes
5. `mobile/src/lib/cloudinary/transforms.ts` — Added `getCardImageUrl` (800px c_limit)
6. `mobile/src/components/composite/full-screen-image-viewer.tsx` — Removed lazy-mount gate (double-click fix), integrated TwoLayerImage, new `width`+`variant` prop contract
7. `mobile/src/components/composite/listing-card.tsx` — Updated to `width={SCREEN_WIDTH}` + `variant="card"`
8. `mobile/src/components/composite/listing-media-gallery.tsx` — Updated to `width={SCREEN_WIDTH}` + `variant="detail"`
9. `mobile/tsconfig.json` — Exclude `*.test.ts`/`*.test.tsx` from typecheck

### Final settings
- **Blur radius:** 22 (token `imageBlurRadius`), platform-aware: 22 on iOS, ~16 on Android (×0.75)
- **Dim overlay (light):** `rgba(16, 59, 42, 0.25)` — ~75% background brightness
- **Dim overlay (dark):** `rgba(11, 31, 24, 0.35)` — ~65% background brightness
- **Card inline variant:** 800px `c_limit` (getCardImageUrl)
- **Detail inline variant:** 1080px `c_limit` (getGalleryImageUrl, cache-shared with viewer)
- **Container height bounds:** min=220px, max=SCREEN_WIDTH×1.2, default aspect=4/3

## Checklist

### Bug fix — double-click
- [ ] **1. Single-tap open (feed card):** Tap a feed card image once → viewer opens immediately
- [ ] **2. Single-tap open (detail):** Tap listing detail main image once → viewer opens immediately
- [ ] **3. No blink on first tap:** No visible blink, restyle, or partial-mount flash
- [ ] **4. Re-open instant:** Dismiss → tap again → instant open

### Viewer behaviour
- [ ] **5. Pinch-to-zoom:** Pinch in/out on viewer → zoom responds
- [ ] **6. Double-tap zoom:** Double-tap in viewer → toggles zoom
- [ ] **7. Swipe navigation:** Multi-image listing → swipe left/right navigates
- [ ] **8. Dismissal:** Swipe down / back → returns to origin

### Two-layer rendering
- [ ] **9. Two layers on feed card:** Blurred dimmed cover bg + sharp contain fg; whole photo visible
- [ ] **10. Two layers on detail:** Same composite on detail main image
- [ ] **11. Background blur ≈22:** Soft fill (Android ≈16 acceptable)
- [ ] **12. Background brightness ≈70%:** Foreground dominant over dimmed background
- [ ] **13. Foreground sharp + uncropped:** 100% opacity, no blur, no stretch, no crop
- [ ] **14. No blur in viewer:** Full-size sharp original in viewer

### Responsive dimensions
- [ ] **15. Portrait container:** Portrait photo → container taller than wide
- [ ] **16. Landscape container:** Landscape photo → container wider than tall
- [ ] **17. Square container:** Square photo → square container
- [ ] **18. No layout shift:** Scroll feed → no card height jumps when images load

### Performance + states
- [ ] **19. Loading state:** Throttle network → themed surface placeholder, fade in
- [ ] **20. Error state:** Invalid URL → themed placeholder, no broken-image icon
- [ ] **21. Cloudinary variant:** Network tab → feed fetches w_800, detail+viewer fetch w_1080
- [ ] **22. expo-image used:** Confirm expo-image (not RN Image) for both layers
- [ ] **23. SmartImage absent:** `grep -rn "SmartImage" mobile/src/` returns nothing

### Theme
- [ ] **24. Dark mode:** Toggle dark theme → two-layer effect readable
- [ ] **25. Light mode:** Toggle light theme → two-layer effect readable

### Existing interactions
- [ ] **26. Existing interactions:** Favorite, dislike, comment, share, contact, navigate all work

### Low-powered Android
- [ ] **27. Feed scroll smoothness:** On low-end device, scroll image-heavy feed → smooth, no jank

## Visual verification record

_Test images required: one portrait (h>w), one landscape (w>h), one square (w≈h)_

| Orientation | Feed card | Listing detail |
|---|---|---|
| Portrait | _screenshot ref_ | _screenshot ref_ |
| Landscape | _screenshot ref_ | _screenshot ref_ |
| Square | _screenshot ref_ | _screenshot ref_ |

## Defect log

_None yet — to be filled during on-device testing._
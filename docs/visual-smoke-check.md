# Visual Smoke Check — Known Gaps Closure (29 December 2026 Workstream)

> Per spec §8.9.1 R4, a successful `npm run build` is **not** sufficient to close
> the workstream. A real-browser visual inspection is required across every
> surface touched by the KGC-001 → KGC-024 task list.

## Instructions

1. Start the dev server: `npm run dev` (uses `--webpack` flag per Turbopack bug).
2. Load each surface listed below in a real browser (Chrome/Edge/Firefox).
3. For each surface, tick every checkbox. If a defect is found, log it in the
   **Defect Log** at the bottom with a description and resolution.
4. Verify mobile parity on an Android emulator or physical device using
   `expo start --dev-client`.
5. Record the verifier name, date, and commit SHA at the top of this file.

## Verification Record

- **Verifier:** _(your name)_
- **Date:** _(YYYY-MM-DD)_
- **Commit SHA:** _(git rev-parse HEAD)_
- **Dev server version:** Next.js 16 (webpack mode)

---

## Web Surfaces

### 1. Homepage feed (`/`)
- [ ] Renders without layout regression
- [ ] Cards display Facebook-post layout (avatar+name left, price right, date below)
- [ ] Count badges visible next to Heart / MessageCircle / ThumbsDown (when count > 0)
- [ ] Count badges suppressed when count === 0
- [ ] Dislike (ThumbsDown) toggle persists on reload
- [ ] Image click opens lightbox (no navigation to detail page)
- [ ] Lightbox: ESC closes, arrow keys navigate, click-outside closes, close button works

### 2. Produce marketplace (`/produce`)
- [ ] Renders without layout regression
- [ ] All cards use Facebook-post layout
- [ ] Count badges render correctly
- [ ] Dislike toggle works
- [ ] Image lightbox works (single + carousel)

### 3. Products marketplace (`/products`)
- [ ] Renders without layout regression
- [ ] All cards use Facebook-post layout
- [ ] Count badges render correctly
- [ ] Dislike toggle works
- [ ] Image lightbox works

### 4. Services marketplace (`/services`)
- [ ] Renders without layout regression
- [ ] ServiceCard uses Facebook-post layout (provider avatar + name + date header)
- [ ] Count badges render correctly
- [ ] Dislike toggle works
- [ ] Image lightbox works (when images present)

### 5. Finance / institutional offerings (`/finance`)
- [ ] Renders without layout regression
- [ ] InstitutionalOfferingCard uses Facebook-post layout (organisation avatar + name + date header)
- [ ] Financial terms (loan amount, interest rate) render in content area
- [ ] Count badges render correctly
- [ ] Dislike toggle works

### 6. Listing detail page (`/listings/[slug]`)
- [ ] Renders without regression
- [ ] Comments section accessible via `#comments` anchor
- [ ] Card-to-detail navigation still works (header/content click)

### 7. Card lightbox (overlay state)
- [ ] Opens on image click without changing URL
- [ ] Body scroll locked while open
- [ ] Focus trapped within overlay (Tab cycles inside)
- [ ] Focus restored to trigger element on close
- [ ] Single image → no prev/next arrows
- [ ] Multiple images → prev/next arrows + position indicator
- [ ] Image load error → error message with working close

---

## Mobile Parity (Android emulator / device)

- [ ] Mobile card layout verified on device/emulator
- [ ] Mobile cards use Facebook-post layout (matches web)
- [ ] Mobile count badges render (favorite / comment / dislike)
- [ ] Mobile dislike toggle calls `setOfferingReaction` and persists
- [ ] Mobile image preview modal (lightbox) works
- [ ] Mobile "See more" uses measured line count (`onTextLayout`), not character heuristic
- [ ] Mobile "See more" does NOT flash (appear-then-disappear) on render

---

## Defect Log

| # | Surface | Defect | Resolution |
|---|---------|--------|------------|
| _(add rows as needed)_ | | | |

---

## Completion Criteria

The workstream is closed only when:
1. All checkboxes above are ticked (or defects are resolved and re-checked).
2. `npm run typecheck` passes (web + mobile).
3. `npm run lint` passes.
4. `npm run build` passes (web).
5. `npx vitest run tests/unit/lib/format-time.test.ts` passes.
6. Android APK builds successfully (`./gradlew assembleRelease`).
7. This document is fully filled in with verifier name, date, and commit SHA.
# Agrilink Kenya — Mobile vs Web Functionality Audit

**Date:** 2026-12-27
**Auditor:** GLM-5.2 (CodeArts Agent)
**Scope:** Full parity audit of `mobile/` (Expo Router, React Native) against `src/` (Next.js 16 App Router) covering routes, API/data-flow, credit system, media/image optimization, and security/auth/RLS.
**Method:** Six parallel deep-dive investigations using explore subagents over the entire codebase, cross-referenced against `supabase/migrations/`, `AGENTS.md`, and the project memory index.

---

## 1. Executive Summary

The mobile client is a **thin client over the Next.js web API** — it has no direct Supabase access, no Daraja credentials, and routes all mutations through authenticated HTTP routes. The security architecture is sound: Clerk-Supabase JWT integration is correctly wired on both sides, RLS is enabled on all 68 tables, every mutating API route verifies the session server-side, and no server secrets leak into the mobile bundle. Publication is server-only on both sides (mobile schemas reject `status: "active"`; a regression test enforces this).

**However, the mobile app is not feature-complete.** The audit identified **62 distinct parity defects** across five categories:

| Category | Defects | Critical | High | Medium | Low |
|---|---|---|---|---|---|
| API & data-flow (response shapes, verbs, missing endpoints) | 37 | 0 | 9 | 21 | 7 |
| Credit & payment system | 11 | 1 | 6 | 3 | 1 |
| Media upload & image optimization | 14 | 2 | 8 | 3 | 1 |
| Security / auth / RLS | 4 | 0 | 1 | 2 | 1 |
| Route/screen parity (web features with no mobile screen) | 13 | 0 | 7 | 5 | 1 |
| **Total** | **79** | **3** | **31** | **34** | **11** |

(Some defects appear in more than one category; the deduplicated count is **62 unique issues**.)

**The three critical issues:**

1. **C-1 — Mobile cannot attach photos to a listing.** The create wizard passes `listingId={null}` to `MediaStep`, so the upload branch is never taken. Even if it were, `createDraftSchema` strips `media_uris` from the payload. The media service exists and is correctly written — it is simply never invoked. (`mobile/src/app/create/[step].tsx:171`, `mobile/src/components/create/media-step.tsx:54`, `mobile/src/schemas/listing.schema.ts:36`)
2. **C-2 — Mobile loads full-resolution Cloudinary URLs with zero optimization.** Every mobile `<Image>` uses the raw `public_url` with no Cloudinary transforms (`c_fill`, `w_`, `q_`, `f_`) and no optimized image library (`expo-image`). Web applies `c_fill,w_400,h_400,q_80` thumbnails and routes cards through `next/image` for AVIF/WebP + responsive sizing. Mobile users download full-resolution images over Kenyan mobile data. (`mobile/src/components/composite/listing-card.tsx:43`, `mobile/src/components/composite/media-gallery.tsx:58`)
3. **C-3 — Mobile credit purchase is broken.** Mobile hardcodes 4 bundles (`bundle-5/10/20/50` at KSh250/450/800/1800) that don't match any seeded `credit_package` (farmer 3/KSh90, supplier 1/40, 5/150, 15/400, 40/1000, service 5/150). It sends `credit_bundle_id` (string slug) which triggers a legacy `pricing_config` path looking for keys like `credit_bundle_bundle-5_credits` — which don't exist. The 50-credit bundle has no config anywhere. Bracket eligibility is never checked. (`mobile/src/app/profile/credits/purchase.tsx:17-22`, `src/services/payment.service.ts:159-164`)

**The single most impactful non-critical issue:**

- **H-1 — Public-browsing-first is broken on mobile.** `/api/listings/[id]` requires auth, so a signed-out mobile user tapping a listing card from the home feed gets a 401. The web has a public Server Component that reads via `getSupabasePublic()` directly. Mobile has no public listing-detail path. (`src/app/api/listings/[id]/route.ts:13-16`)

---

## 2. Architecture Overview

### 2.1 Web (`src/`)

- **Framework:** Next.js 16 App Router. Server Components by default; `"use client"` only for interactivity.
- **Routes:** 67 page routes + ~110 API routes across 6 route groups (`(public)`, `(auth)`, `(profile)`, `(admin)`, `(create)`, onboarding).
- **Data access:** Five Supabase clients with distinct trust boundaries:
  - `getSupabaseBrowser()` — client, anon RLS.
  - `getSupabasePublic()` / `getSupabasePublicSafe()` — server, anon RLS, for public reads.
  - `getSupabaseAuthenticated()` — server, Clerk JWT as Bearer, user RLS. **Supports mobile Bearer-token fallback.**
  - `getSupabaseServiceRole()` — server, bypasses RLS, for webhooks/cron/audit/admin.
- **Services:** 67 service files in `src/services/` — all server-only, business logic lives here, never in UI.
- **Auth:** Clerk v7 + Supabase JWT template. Middleware protects `/admin`, `/onboarding`, `/create`, `/profile`. Everything else is public.
- **Payments:** Daraja M-Pesa STK Push, server-side only. Callback IP-allowlisted. `authorise_publication` RPC is the single source of truth for publication (SECURITY DEFINER, service-role only).

### 2.2 Mobile (`mobile/`)

- **Framework:** Expo SDK 58, Expo Router, React Native.
- **Routes:** 30 screen files across 5 groups (root, `(tabs)`, `(auth)`, `(onboarding)`, nested detail/create/profile).
- **Data access:** **Zero direct Supabase access.** All data flows through Axios → Next.js API routes. Confirmed by grep: no `createClient`/`@supabase/supabase-js` import in mobile services.
- **Services:** 13 runtime service files in `mobile/src/services/`, each returning `ApiResult<T> = { ok: true, data } | { ok: false, error }`.
- **Query hooks:** 13 hook modules (~40 hooks) over TanStack Query. Payment status polls every 3s; unread notifications every 30s.
- **Auth:** Clerk Expo + `ApiAuthBridge` wires `getToken()` into Axios interceptor → `Authorization: Bearer <jwt>` on every request. 401 → redirect to sign-in. Redirect allow-list blocks open-redirect vectors.
- **Admin:** No mobile admin UI. Admin badge opens `http://10.0.2.2:3000/admin` via `Linking.openURL` — **hardcoded dev URL, won't work in production.**

### 2.3 Trust boundary diagram

```
┌─────────────────┐     Bearer JWT      ┌──────────────────────────┐
│  Mobile (Expo)  │ ──────────────────► │  Next.js API routes      │
│  Axios + Clerk  │                     │  getSession() verifies   │
│  tokenCache     │ ◄────────────────── │  via CLERK_SECRET_KEY    │
└─────────────────┘     JSON response   └──────────┬───────────────┘
                                                   │ service-role / authenticated
                                                   ▼
                                          ┌──────────────────────────┐
                                          │  Supabase (RLS-enforced) │
                                          │  + authorise_publication │
                                          │  + Daraja (server-only)  │
                                          └──────────────────────────┘
```

---

## 3. Route & Screen Parity

### 3.1 Web pages with NO mobile equivalent

| # | Web route | Functionality | Severity |
|---|---|---|---|
| 1 | `/marketplace` | Full searchable marketplace with FilterSidebar | High — mobile has `/search` but no dedicated marketplace browse |
| 2 | `/produce` | Produce-only marketplace (ISR 5min) | Medium — mobile uses `/category/[slug]` instead |
| 3 | `/products` | Products-only marketplace (ISR 5min) | Medium — same |
| 4 | `/explore` | Overview of all 4 marketplace areas | Low |
| 5 | `/buyer-requests` | Public buyer requests list | High — no mobile buyer-requests screen |
| 6 | `/services` | Professional services marketplace | High — no mobile services screen |
| 7 | `/services/[id]` | Service detail with enquiry form | High |
| 8 | `/finance` | Financial products marketplace | High — no mobile finance screen |
| 9 | `/institutions` | Institutions directory | High |
| 10 | `/institutions/[id]` | Institution profile | High |
| 11 | `/suppliers/[id]` | Supplier storefront | High |
| 12 | `/sellers/[profileId]` | Seller public profile | Medium — mobile has no seller profile screen |
| 13 | `/pricing` | Pricing page | Low |
| 14 | `/how-it-works`, `/safety`, `/help`, `/about`, `/contact`, `/privacy`, `/terms` | Static info pages | Low — could open in web view |
| 15 | `/profile/[username]/subscriptions` | Subscription history | Medium |
| 16 | `/profile/[username]/verification` | Verification submissions | Medium |
| 17 | `/admin/*` (27 pages) | Admin dashboard | Intentional — admin is web-only by design |

### 3.2 Mobile screens with NO web equivalent

| # | Mobile route | Functionality | Notes |
|---|---|---|---|
| 1 | `/search-filters` (modal) | Compose search filters | Web has FilterSidebar inline — parity OK |
| 2 | `/profile/credits/purchase` | Buy credits screen | **Web's `BuyCredits` component is dead code** — never imported. Mobile is the only functioning credit-purchase UI (though broken, see C-3). |

### 3.3 Mobile placeholders (not yet implemented)

| # | Mobile route | Status |
|---|---|---|
| 1 | `/(auth)/forgot-password` | `<Placeholder>` — not implemented |
| 2 | `/profile/listings/[id]/edit` | `<Placeholder>` — no edit-listing UI |
| 3 | `/profile/settings/delete` | `<Placeholder>` — no delete-account UI |

---

## 4. API & Data-Flow Parity (37 defects)

### 4.1 Root cause

The web API has **no single response-envelope convention**. Three patterns coexist arbitrarily:
- `{ok: true, data: T}` / `{ok: false, error}` — used by `search`, `discovery-feed`, `search/natural-language`.
- Named-key envelope (`{listing:...}`, `{profile:...}`, `{categories:[]}`, `{counties:[]}`, `{posts:[]}`, `{notifications:[]}`, `{favorites:[]}`, `{payments:[]}`, `{media:[]}`, `{asset:...}`, `{totalRemaining}`, `{success:true}`) — the majority.
- Bare object (no envelope) — `payments/initiate`, `media/upload-url`, comments, reactions, onboarding.

The mobile `apiGet`/`apiPost` helpers only handle patterns 1 and 3 (`response.data.data ?? response.data`). Named-key responses require per-service custom unwrapping — which was done for `listing`, `profile`, `categories`, `counties`, `credits/balance` but **missed for 18 other endpoints**.

### 4.2 Wrong HTTP verb (mobile sends a verb the web route does not define)

| # | Endpoint | Mobile sends | Web expects | Mobile file:line | Web file:line |
|---|---|---|---|---|---|
| V1 | `/comments/{id}/reaction` | POST | **PUT** | `mobile/src/services/interaction.service.ts:91` | `src/app/api/comments/[commentId]/reaction/route.ts:7` |
| V2 | `/offerings/{cat}/{oid}/reaction` | POST | **PUT** | `mobile/src/services/interaction.service.ts:111` | `src/app/api/offerings/[category]/[offeringId]/reaction/route.ts:29` |
| V3 | `/notifications` (mark all read) | PATCH | **POST** | `mobile/src/services/notification.service.ts:15` | `src/app/api/notifications/route.ts:22` |
| V4 | `/search/natural-language` | GET | **POST** | `mobile/src/services/search.service.ts:36` | `src/app/api/search/natural-language/route.ts:9` |
| V5 | `/account/delete` | DELETE | **POST** | `mobile/src/services/profile.service.ts:89` | `src/app/api/account/delete/route.ts:11` |
| V6 | `/favorites/{listingId}` (toggle) | POST | **no POST** (DELETE only) | `mobile/src/services/interaction.service.ts:151` | `src/app/api/favorites/[listingId]/route.ts:6` |

**Impact:** Every one of these calls returns 404/405 at runtime. Reactions, mark-all-read, NL search, account deletion, and favorite-toggle are all non-functional on mobile.

### 4.3 Mobile calls endpoints that don't exist on web (→ 404)

| # | Mobile endpoint | Mobile file:line | Web status |
|---|---|---|---|
| M1 | `/notifications/register` | `mobile/src/lib/device/push-registrar.ts:21` | No route |
| M2 | `/notifications/unregister` | `mobile/src/lib/device/push-registrar.ts:30` | No route |
| M3 | `/notifications/unread-count` | `mobile/src/services/notification.service.ts:19` | No route |
| M4 | `/geo-entities` | `mobile/src/services/county.service.ts:31,35` | No route |
| M5 | `/categories/{slug}` | `mobile/src/services/category.service.ts:29` | No `[slug]` route |
| M6 | `/categories/tree` | `mobile/src/services/category.service.ts:33` | No `/categories/tree` route |
| M7 | `/profile/{username}/overview` | `mobile/src/services/profile.service.ts:73` | No `overview` route |
| M8 | `/profile/{username}/public` | `mobile/src/services/profile.service.ts:77` | No `public` route |
| M9 | `/listings/{id}/contact-preferences` | `mobile/src/services/contact.service.ts:16` | No route |

**Impact:** Push notification registration, unread-count badge, locality dropdown, category-by-slug, category tree, profile overview, public profile, and contact-preferences all fail silently. The home feed's `useCategories` likely returns empty, breaking the category grid.

### 4.4 Envelope/shape mismatch (mobile unwrap ≠ web actual response)

| # | Endpoint | Web returns | Mobile expects | Web:line | Mobile:line |
|---|---|---|---|---|---|
| S1 | `/notifications` GET | `{notifications: []}` | `{items, total, hasMore}` | `notifications/route.ts:15` | `notification.service.ts:7` |
| S2 | `/notifications` mark-all | `{success: true}` | `{updated: boolean}` | `notifications/route.ts:31` | `notification.service.ts:15` |
| S3 | `/notifications/{id}` PATCH | `{success: true}` | `{updated: boolean}` | `notifications/[id]/route.ts:19` | `notification.service.ts:11` |
| S4 | `/favorites` GET | `{favorites: []}` | `{items: [{listing_id}]}` | `favorites/route.ts:16` | `interaction.service.ts:155` |
| S5 | `/favorites/{id}` DELETE | `{success: true}` | `{removed: boolean}` | `favorites/[listingId]/route.ts:19` | `interaction.service.ts:159` |
| S6 | `/media` GET | `{media: []}` | bare `[]` | `media/route.ts:35` | `media.service.ts:45` |
| S7 | `/media/{id}` DELETE | **204 empty** | `{deleted: boolean}` | `media/[id]/route.ts:28` | `media.service.ts:41` |
| S8 | `/media/confirm` POST | `{asset: MediaAsset}` | bare `ConfirmResult` | `media/confirm/route.ts:53` | `media.service.ts:37` |
| S9 | `/profile/{u}/payments` GET | `{payments: []}` | bare `[]` | `payments/route.ts:19` | `profile.service.ts:107` |
| S10 | `/profile/{u}/credits` GET | `{credits, transactions}` | bare `CreditSummary` | `credits/route.ts:23` | `profile.service.ts:93` |
| S11 | `/profile/{u}/saved` GET | `{listings, sellers}` | `{items: [{listing_id}]}` | `saved/route.ts:19` | `profile.service.ts:111` |
| S12 | `/profile/{u}/settings` PATCH | `{profile}` | bare `Profile` | `settings/route.ts:58` | `profile.service.ts:85` |
| S13 | `/payments/{id}` GET | `{payment}` | bare `Payment` | `payments/[id]/route.ts:24` | `payment.service.ts:29` |
| S14 | `/comments/{id}` DELETE | `{success: true}` | `{deleted: boolean}` | `comments/[id]/route.ts:50` | `interaction.service.ts:71` |
| S15 | `/comments/{id}/reports` POST | `{success: true}` | `{reported: boolean}` | `reports/route.ts:31` | `interaction.service.ts:127` |
| S16 | `/offerings/.../share` POST | `{success: true}` | `{shared: boolean}` | `share/route.ts:39` | `interaction.service.ts:147` |
| S17 | `/onboarding/simplified` POST | `{profileId}` | bare `Profile` | `simplified/route.ts:41` | `onboarding.service.ts:39` |
| S18 | `/onboarding/listing-context` POST | `{profileId, creditRules}` | bare `Profile` | `listing-context/route.ts:34` | `onboarding.service.ts:135` |

**Impact:** Even where the verb and endpoint are correct, the mobile service reads the wrong field name from the response. `getNotifications` reads `body.items` but the server sends `body.notifications` → `undefined` → UI shows empty. `getPaymentHistory` reads `body` as `Payment[]` but server sends `{payments: [...]}` → array methods fail. And so on.

### 4.5 Field-name mismatch inside an otherwise-correct envelope

| # | Endpoint | Issue | Web:line | Mobile:line |
|---|---|---|---|---|
| F1 | `/listings/{id}` GET | Web sends `listing_image`; mobile `ListingWithRelations` expects `images` | `listings/[id]/route.ts:51` | `listing.types.ts:90` + `listing.service.ts:59` |

### 4.6 Request payload mismatch (mobile sends a body web will reject)

| # | Endpoint | Issue | Web:line | Mobile:line |
|---|---|---|---|---|
| P1 | `/listings/{id}/report` POST | Web requires `reason` ∈ `{inaccurate_description, prohibited_item, spam_or_fraud, inappropriate_content, price_manipulation, counterfeit_goods, other}` + `description` min 10 chars (required). Mobile sends `reason` ∈ `{unrelated_advertisement, spam, fraudulent_promotion, misleading_information, inappropriate_content, other}` + `description` optional. | `report/route.ts:8-19` | `report-modal.tsx:9-16,33-36` |
| P2 | `/account/delete` POST | Web requires `{confirm: "DELETE"}`. Mobile `apiDelete` sends no body. | `account/delete/route.ts:7-9` | `profile.service.ts:89` |
| P3 | `/search/natural-language` POST | Web expects body `{phrase}`. Mobile sends GET with `?q=`. | `natural-language/route.ts:13-14` | `search.service.ts:36` |

### 4.7 Web direct Supabase calls (mobile cannot reach these)

These web Server Components call Supabase directly, bypassing the API layer. Mobile has no way to reach this data:

- `src/app/(public)/listings/[slug]/page.tsx:52` — listing detail via `getSupabaseServiceRole`
- `src/app/(public)/explore/page.tsx:21`, `services/page.tsx:10`, `services/[id]/page.tsx:13`, `institutions/page.tsx:18`, `institutions/[id]/page.tsx:15`, `finance/page.tsx:10`, `sellers/[profileId]/page.tsx:28,45` — all via `getSupabasePublic`
- `src/app/(profile)/profile/[username]/posts/page.tsx:39`, `verification/page.tsx:16`, `subscriptions/page.tsx:16` — via `getSupabaseAuthenticated`

**Impact:** Mobile cannot show service offerings, institutional offerings, finance products, institutions, supplier storefronts, seller profiles, subscriptions, or verification history — there are no API routes for these, and mobile cannot call Supabase directly.

---

## 5. Credit & Payment System

### 5.1 Source of truth (verified correct)

- **Tables:** `listing_credit` (balances), `credit_transaction` (ledger), `credit_package` (per-bracket packages, seeded migration 148), `bracket_token_rate` (per-bracket × activity rates, seeded migration 169, fixed 179), `payment`, `subscription`.
- **Authoritative RPC:** `authorise_publication(p_listing_id, p_profile_id, p_actor, p_method, p_payment_id, p_subscription_id, p_bypass_reason)` — `SECURITY DEFINER`, `REVOKE EXECUTE` from `public, anon, authenticated`, service-role only. Four methods: `credits`, `direct_payment`, `free_entitlement`, `admin_exemption`. Atomic + idempotent. Captures immutable `pricing_snapshot`.
- **Concurrency:** `FOR UPDATE` (wait, not SKIP LOCKED) on listing, credit, subscription, and payment rows — fixed in migration 178. Three-layer concurrency firewall prevents double-spend and double-publication.
- **Legacy wrappers** (`consume_credit_and_publish`, `consume_subscription_and_publish`) now thin delegates to `authorise_publication`.

### 5.2 Web flow (verified correct)

1. **Publish** (`/api/listings/[id]/publish`): decision tree → `admin_exemption` / `free_entitlement` / `credits` / `subscription` / `direct_payment` (auto-buys first package for bracket, auto-publishes on callback).
2. **Buy credits** (`/api/profile/[username]/credits/purchase`): `initiatePayment` → Daraja STK Push → callback → `fulfil_payment` RPC → `listing_credit` + `credit_transaction('purchase')`.
3. **Daraja server-side only.** Credentials in `src/lib/env.ts`, never `NEXT_PUBLIC_`. Mobile security test forbids them in mobile source.

### 5.3 Mobile flow (verified correct routing, broken payload)

Mobile correctly routes all payments through `/api/payments/initiate` and `/api/payments/[id]` (polling). Publication goes through `/api/listings/[id]/publish` → server-side `authorise_publication`. **No client-side publication bypass exists** (schemas reject `status: "active"`, regression test enforces).

### 5.4 Credit system defects

| # | Defect | Severity | Files |
|---|---|---|---|
| C-3 | Mobile hardcodes 4 bundles (`bundle-5/10/20/50` at KSh250/450/800/1800) that match no seeded `credit_package`. Sends `credit_bundle_id` (string) → legacy `pricing_config` path → keys don't exist → 50-credit bundle has no config anywhere. | **Critical** | `mobile/src/app/profile/credits/purchase.tsx:17-22`, `src/services/payment.service.ts:159-164` |
| CS-1 | Mobile credit purchase ignores bracket eligibility. Web calls `resolve_credit_rules` RPC; mobile doesn't know the user's bracket. | High | same |
| CS-2 | Mobile `CreditSummary` type drops `transactions`. Web returns `{credits, transactions}`; mobile fetches then discards the transaction ledger. | High | `mobile/src/types/credit.types.ts:19-24`, `mobile/src/services/profile.service.ts:92-94` |
| CS-3 | Web `BuyCredits` component is **dead code** — never imported. Web has no functioning credit-purchase UI. | High | `src/components/credits/buy-credits.tsx:19-126` (grep confirmed zero consumers) |
| CS-4 | Web `/credits` link is broken — `PublishButton` does `router.push("/credits")` on 402, but no `/credits` route exists (only `/profile/[username]/credits`). | High | `src/components/publish-button.tsx:239` |
| CS-5 | No mobile subscription management screen. | Medium | — |
| CS-6 | No mobile admin refund / admin bypass publication. | Medium | — |
| CS-7 | No mobile featured-upgrade, business-package, listing-renewal, or buyer-request-renewal payment flows. | Medium | — |
| CS-8 | No mobile publish button on listing detail or My Listings. A user who saves a draft and exits cannot publish it later from mobile. | High | `mobile/src/app/listing/[id].tsx`, `mobile/src/app/profile/listings/index.tsx:159-204` |
| CS-9 | Mobile credit-balance display works (correctly unwraps `{totalRemaining}`). | ✅ OK | — |
| CS-10 | Mobile payment history works (modulo envelope mismatch S9). | ⚠️ See S9 | — |

---

## 6. Media Upload & Image Optimization

### 6.1 Web media upload (verified correct)

Three-step signed-URL protocol: `/api/media/upload-url` → direct POST to Cloudinary → `/api/media/confirm`. Persists to `entity_media` with `public_url` (raw) + `thumbnail_url` (`c_fill,w_400,h_400,q_80`). Limits enforced server-side: 4 images + 1 video + 5 docs, total 10. Profile image has a separate flow at `/api/profile/image/*`.

### 6.2 Web image display

| Surface | Element | URL | Cloudinary transform | next/image |
|---|---|---|---|---|
| Listing card | `CardShell` | `primary_image_url` | None | Yes (AVIF/WebP, responsive `sizes`) |
| Discovery feed | `next/image` 80×80 | `primary_image_url` | None | Yes |
| Detail hero | `<img>` | `publicUrl` | **None** | No |
| Detail thumbnails | `<img>` | `thumbnailUrl` | `c_fill,w_400,h_400,q_80` | No |
| Manager/preview | `<img>` | `thumbnailUrl` | `c_fill,w_400,h_400,q_80` | No |
| Lightbox | `<img>` | `publicUrl` | None | No |

**SmartImage was rolled back 2026-12-22 — confirmed gone** (grep returns 0 matches in `src/`).

### 6.3 Mobile media upload (scaffolding, not wired)

| # | Defect | Severity | Files |
|---|---|---|---|
| C-1 | **Mobile cannot attach photos to a listing.** Wizard passes `listingId={null}` to `MediaStep`; upload branch skipped. `createDraftSchema` strips `media_uris`. | **Critical** | `mobile/src/app/create/[step].tsx:171`, `media-step.tsx:54`, `listing.schema.ts:36` |
| MU-1 | No video upload. `media-picker.ts:34` restricts to `MediaTypeOptions.Images`; `media.service.ts:67` hardcodes `media_type: "image"`. | High | — |
| MU-2 | No document upload. Picker is images-only. | High | — |
| MU-3 | Profile image upload is display-only. `profile/edit.tsx:111` renders existing URL in `<Image>`; no picker, no upload button. | High | — |
| MU-4 | Edit-listing media management missing. `profile/listings/[id]/edit.tsx` is a `<Placeholder>`. | High | — |
| MU-5 | No set-primary / reorder in mobile media service. | Medium | — |
| MU-6 | UI says "up to 8 photos" but server limit is 4. 5th image → 422. | Medium | `media-step.tsx:172,35` |
| MU-7 | No client-side size limit check (only `quality: 0.8` compression). | Low | — |

### 6.4 Mobile image display (zero optimization)

| Surface | Element | URL | Cloudinary transform | Optimized library |
|---|---|---|---|---|
| Listing card | RN `Image` | `primary_image_url` (raw) | **None** | No |
| Detail gallery | RN `Image` | `image_url` (raw) | **None** | No |
| Profile avatar | RN `Image` | `profile_image_url` (raw) | **None** | No |
| Media step preview | RN `Image` | local file URI | N/A | No |

| # | Defect | Severity | Files |
|---|---|---|---|
| C-2 | **Every mobile image loads a raw Cloudinary URL with no transforms and no optimized library.** Web applies `c_fill,w_400,h_400,q_80` thumbnails + next/image AVIF/WebP. Mobile downloads full-resolution over Kenyan mobile data. | **Critical** | `listing-card.tsx:43`, `media-gallery.tsx:58`, `profile.tsx:135`, `edit.tsx:113` |
| IO-1 | Mobile `listing_image` type has no `thumbnail_url` field — the gallery discards it even if the API returned it. | High | `mobile/src/types/search.types.ts:60` |
| IO-2 | No `expo-image` (which supports native decoding, caching, transitions). Uses plain RN `Image`. | High | — |
| IO-3 | No lightbox / fullscreen zoom. | Medium | — |
| IO-4 | No video playback in mobile gallery. | High | — |
| IO-5 | No document download links. | High | — |

---

## 7. Security, Auth & RLS

### 7.1 Verified correct

- **Clerk-Supabase JWT integration** correctly wired on both sides. Mobile `ApiAuthBridge` injects Bearer token; web `getSessionFromBearerToken()` verifies with `CLERK_SECRET_KEY`.
- **RLS enabled on all 68 tables.** No table missing RLS.
- **`profile_public` view** correctly used by 5 services for anon profile reads. `profile` table has only `user read own profile` policy.
- **All mutating API routes** check `getSession()` server-side (160 matches across `src/app/api/**`). Zero mutating routes skip auth.
- **Admin actions** gated by `hasPermission(session, "...")` — fail-closed if `role` is null.
- **No secrets leak to mobile.** `mobile/src/lib/env.ts` has only `EXPO_PUBLIC_*` vars. Security regression test forbids `SUPABASE_SERVICE_ROLE_KEY`, `CLERK_SECRET_KEY`, `DARAJA_*`, `CLOUDINARY_API_SECRET` in mobile source.
- **No direct Supabase access from mobile** (grep confirmed).
- **Publication is server-only.** Mobile schemas reject `status: "active"`; regression test enforces. `authorise_publication` RPC is `SECURITY DEFINER`, service-role only.
- **Daraja server-side only.** Mobile never calls Daraja directly.
- **Deep-link / redirect allow-list** blocks `//`, `://`, non-`/`-prefixed, and non-allow-listed paths. No open-redirect surface.
- **Cron routes** authenticated via `CRON_SECRET` Bearer.
- **Webhook** verifies Svix signature.
- **Payment callback** IP-allowlisted, fail-closed in production if no allow-list configured.

### 7.2 Security defects

| # | Defect | Severity | Files |
|---|---|---|---|
| H-1 | **Public-browsing-first broken on mobile.** `/api/listings/[id]` requires auth → signed-out mobile users get 401 when tapping a listing card. Web has a public Server Component. | High | `src/app/api/listings/[id]/route.ts:13-16` |
| SE-1 | Contact endpoint uses `getSupabaseServiceRole()` to read `contact_preferences` by `id` only, bypassing RLS. Attacker can probe draft/suspended listings for contact-method availability (boolean only, no PII). | Low | `src/app/api/listings/[id]/contact/route.ts:45-50` |
| SE-2 | Cron secret comparison is non-constant-time (`!==`). Theoretical timing attack; `CRON_SECRET` is high-entropy and route is Vercel-Cron-only. | Low | `src/app/api/cron/listing-expiry/route.ts:15` |
| SE-3 | Mobile admin button opens hardcoded `http://10.0.2.2:3000/admin` — Android emulator localhost alias, won't work in production. | Medium | `mobile/src/app/(tabs)/profile.tsx:61-63` |
| SE-4 | Mobile Notifications tab has no auth gate. Signed-out user tapping it gets 401 → error state (not a security issue, but a UX gap). | Low | `mobile/src/app/(tabs)/notifications.tsx` |
| SE-5 | Mobile bearer path does not self-heal a missing profile row (unlike web cookie path which calls `upsertProfileFromClerk`). Mobile users with missing profile must wait for Clerk webhook or re-sign-in on web. | Low | `src/services/auth.service.ts:29-34` |
| SE-6 | `share` endpoint records anon IP + UA as `visitorIdentifier`. PII-adjacent; ensure privacy policy discloses. | Low | `src/app/api/offerings/[category]/[offeringId]/share/route.ts:27-30` |

### 7.3 Admin role verification (note, not a defect)

Mobile admin role is read from JWT `publicMetadata.role` (template-dependent). If the Clerk JWT template is misconfigured to omit `publicMetadata.role`, `hasPermission()` returns `false` for everything — **fail-closed (safe)**, but mobile admin users would silently lose all admin API access. **Recommendation:** verify the JWT template in the Clerk Dashboard includes `publicMetadata.role`.

---

## 8. Consolidated Findings (severity-ranked)

### Critical (3)

| ID | Finding | Fix |
|---|---|---|
| C-1 | Mobile cannot attach photos to a listing | Wire `MediaStep` to real listing ID after draft creation; add `media_uris` to `createDraftSchema` or upload post-draft-creation via `/api/media/upload-url` + `/api/media/confirm` |
| C-2 | Mobile loads full-resolution Cloudinary URLs with zero optimization | Add `thumbnail_url` to mobile `listing_image` type; use `thumbnailUrl` in gallery; introduce `expo-image` + Cloudinary transform helper for cards |
| C-3 | Mobile credit purchase is broken (wrong bundle IDs/prices, legacy path) | Fetch `credit_package` rows from server; send `credit_package_id` (UUID) not `credit_bundle_id` (string); add `/api/credit-packages` endpoint |

### High (19)

| ID | Finding |
|---|---|
| H-1 | Public-browsing-first broken on mobile (listing detail 401 for anon) |
| V1-V6 | 6 wrong-HTTP-verb bugs (reactions, mark-all-read, NL search, account delete, favorite toggle) |
| M1-M9 | 9 missing endpoints (push register/unregister, unread-count, geo-entities, categories/{slug}, categories/tree, profile overview/public, contact-preferences) — note: some of these are "only" 6 unique missing endpoints since M1/M2 are push-registrar, but each mobile call site fails |
| CS-1 | Mobile credit purchase ignores bracket eligibility |
| CS-2 | Mobile `CreditSummary` drops transactions |
| CS-3 | Web `BuyCredits` is dead code — no web credit-purchase UI |
| CS-4 | Web `/credits` link is broken (404) |
| CS-8 | No mobile publish button on listing detail / My Listings |
| MU-1 | No mobile video upload |
| MU-2 | No mobile document upload |
| MU-3 | Mobile profile image upload is display-only |
| MU-4 | Mobile edit-listing is a placeholder |
| IO-1 | Mobile `listing_image` type has no `thumbnail_url` |
| IO-2 | No `expo-image` |
| IO-4 | No mobile video playback |
| IO-5 | No mobile document download |
| F1 | `listing_image` vs `images` field-name mismatch |
| P1 | Report reason enum mismatch (mobile sends values web rejects) |
| Route parity | 7 web feature areas with no mobile screen (buyer-requests, services, finance, institutions, suppliers, sellers, subscriptions management) |

### Medium (15)

S2-S18 (envelope mismatches), CS-5/CS-6/CS-7 (subscription/admin-refund/featured/renewal flows), MU-5/MU-6 (set-primary/8-photos), IO-3 (no lightbox), SE-3 (hardcoded admin URL), route parity (produce/products/explore/sellers/verification static pages).

### Low (7)

MU-7 (no size check), SE-1/SE-2/SE-4/SE-5/SE-6 (minor security hardening), P2/P3 (payload mismatches for account-delete and NL search), route parity (static info pages).

---

## 9. Self-Critique

I was asked to be my own critic. Here are the weaknesses of this audit:

### 9.1 What this audit did NOT verify

1. **Runtime behavior.** Every finding is from static code analysis (file reads + grep). I did not run the mobile app against the web API to confirm the 404s/405s/shape-mismatches at runtime. Some "defects" might be masked by fallback logic I didn't trace (e.g., `apiGet`'s `response.data.data ?? response.data` fallback might accidentally work for some shapes).
2. **The web API response shapes were inferred from route handler code, not from actual HTTP responses.** A route that says `return Response.json({ listing })` might be wrapped by middleware that re-envelopes it. I did not find such middleware, but I didn't exhaustively trace every response path.
3. **Database state.** I assumed migrations are applied. The memory index notes migrations 187-196 are "pending production application" — if they're not applied, some RPCs (`authorise_publication` in its final FOR-UPDATE form, `search_listings` with primary_image_url) may not exist in production, breaking both web and mobile.
4. **Clerk JWT template configuration.** I flagged this as a note (§7.3) but cannot verify the template includes `publicMetadata.role` without Dashboard access.
5. **Cloudinary cloud name / API key rotation.** I verified no secrets leak to mobile, but didn't verify the Cloudinary cloud name in `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` matches the server's `CLOUDINARY_CLOUD_NAME`.
6. **EAS build configuration.** I didn't audit `mobile/eas.json` for build-time secret injection or environment variable mapping beyond the env validation schema.

### 9.2 Where I might be wrong

1. **Some "missing endpoint" findings (M4-M9) might exist under different paths.** I searched `src/app/api/` for exact path matches. If the web has `/api/geo-entities` under a different folder name (e.g., `/api/geo/hierarchy`), I would have missed it. The explore agent did a thorough path scan, but a second pass with fuzzy matching would increase confidence.
2. **The envelope mismatches (S1-S18) assume the mobile service reads the wrong field.** But if the mobile `apiGet` helper's fallback (`response.data.data ?? response.data`) happens to produce the right shape for some of these, the runtime impact is lower than stated. For example, `/notifications` returns `{notifications: [...]}` — `apiGet` would return `{notifications: [...]}` (no `.data` key, so fallback to bare response), and the mobile service reads `body.items` which is `undefined`. This is a real bug. But for `/media` returning `{media: [...]}`, the service reads `body` as `MediaAsset[]` — it would get `{media: [...]}` (an object, not an array), and array methods would fail. So the impact is real but the exact failure mode varies.
3. **C-1 (cannot attach photos) might be partially mitigated.** If the wizard creates the draft first and then the user navigates to edit-listing (currently a placeholder), they could upload there. But the edit-listing screen is a `<Placeholder>`, so this path is also broken. The finding stands.
4. **C-3 (credit purchase broken) — the legacy `credit_bundle_id` path in `payment.service.ts:159-164` might actually work if `pricing_config` has keys like `credit_bundle_bundle-5_credits`.** I inferred from migration 21 that only `credit_bundle_5_credits`, `credit_bundle_10_credits`, `credit_bundle_20_credits` exist (no `bundle-` prefix, no 50). But I didn't query the production `pricing_config` table. If someone manually added the keys, the bug is less severe than stated. Still, the prices don't match any bracket, and bracket eligibility is never checked.

### 9.3 What I would do differently with more time

1. **Run the mobile app against a staging API** and exercise every screen, capturing HTTP traffic to confirm every defect at runtime.
2. **Write a contract test** that asserts every mobile service call against the actual web API response schema (snapshot tests). This would have caught all 37 API defects automatically.
3. **Audit the web API for a single response-envelope convention** and propose a refactor (either `{ok, data}` everywhere or `{data}` everywhere) to prevent this class of bug from recurring.
4. **Trace the `apiGet` fallback logic** against every web response shape to produce a precise runtime-impact matrix (which mismatches cause `undefined` vs TypeError vs silent wrong-data).
5. **Verify the Clerk JWT template** includes `publicMetadata.role` by decoding a real token.
6. **Check production migration state** — which of 187-196 are applied, and whether `authorise_publication` and `search_listings` are in their final forms.

### 9.4 Bias check

- I may have **over-weighted** the API envelope mismatches as "High" — many are "Medium" in practice because the UI fails gracefully (shows empty state rather than crashing). The true user-facing severity is lower for read paths, higher for mutation paths.
- I may have **under-weighted** the route-parity gaps. The absence of services, finance, institutions, buyer-requests, and supplier storefronts on mobile means the mobile app covers maybe 40% of the web's marketplace functionality. This is a bigger strategic gap than any single API bug.
- The "Critical" designation for C-2 (image optimization) is debatable. It's a performance/cost issue, not a correctness issue. But on Kenyan mobile data, downloading full-resolution images is genuinely unusable — so I kept it Critical.

---

## 10. Remediation Roadmap (recommended order)

### Phase 1 — Stop the bleeding (correctness)

1. **Fix the 6 wrong-HTTP-verb bugs** (V1-V6). One-line changes each in mobile services.
2. **Add the 9 missing web API endpoints** (M1-M9) OR point mobile services at existing equivalents. Some are quick (`/notifications/unread-count` → add a GET handler; `/categories/tree` → add a route). Others require new routes (`/geo-entities`, `/profile/{u}/overview`, `/profile/{u}/public`).
3. **Fix the 18 envelope mismatches** (S1-S18). Either change mobile services to read the correct field, OR (better) standardize the web API on one envelope convention and update both sides.
4. **Fix the 3 request-payload mismatches** (P1-P3).
5. **Fix the field-name mismatch** (F1: `listing_image` → `images`).

### Phase 2 — Critical functionality

6. **C-1: Wire mobile media upload.** After draft creation, navigate to a media step that uploads via `/api/media/upload-url` + `/api/media/confirm` with the real listing ID. Add `media_uris` to `createDraftSchema` OR upload post-draft.
7. **C-3: Fix mobile credit purchase.** Add `/api/credit-packages` endpoint; mobile fetches packages, sends `credit_package_id` (UUID).
8. **H-1: Add public listing detail endpoint.** Either relax `/api/listings/[id]` GET to allow `session === null` (use `getSupabasePublic()` for anon path) or add `/api/listings/[id]/public`.
9. **CS-4: Fix web `/credits` link** → `/profile/[username]/credits`.
10. **CS-8: Add publish button** to mobile listing detail and My Listings for draft listings.

### Phase 3 — Image optimization

11. **C-2: Add `thumbnail_url` to mobile types.** Use `thumbnailUrl` in gallery. Introduce `expo-image` for cards. Add a Cloudinary transform helper (`c_fill,w_{width},h_{height},q_auto,f_auto`).
12. **IO-1: Update mobile `listing_image` type** to include `thumbnail_url`.
13. **IO-2: Replace RN `Image` with `expo-image`** for remote URLs (native decoding, caching, transitions).

### Phase 4 — Feature parity

14. Add mobile screens for: services, finance, institutions, buyer-requests, suppliers, sellers, subscriptions management, verification.
15. Add mobile video upload + playback (`expo-av`).
16. Add mobile document upload + download.
17. Add mobile profile image upload.
18. Implement mobile edit-listing (replace `<Placeholder>`).

### Phase 5 — Hardening

19. SE-1: Replace service-role contact-preferences lookup with `getSupabasePublic()`.
20. SE-2: Use `crypto.timingSafeEqual` for cron secret comparison.
21. SE-3: Make admin URL configurable (`EXPO_PUBLIC_ADMIN_URL`).
22. SE-4: Add auth gate to Notifications tab.
23. SE-5: Self-heal missing profile on mobile bearer path.
24. Standardize web API response envelope convention + add contract tests.

---

## 11. Verdict

The mobile app is a **correctly architected but incomplete thin client**. The security model is sound — no secrets leak, no client-side publication, RLS enforced, auth verified server-side. But the mobile app covers roughly **40% of web functionality**, and much of what exists is broken at the API boundary due to inconsistent response envelopes and missing endpoints. The three critical issues (no photo upload, no image optimization, broken credit purchase) make the mobile app **not production-ready** for its core use case (a farmer creating and browsing listings on a phone).

The web app has its own defect (dead `BuyCredits` component, broken `/credits` link) but is otherwise functionally complete.

**Recommended priority:** Phase 1 (stop the bleeding) is mostly mechanical and could be done in a day. Phase 2 (critical functionality) is another day. Phase 3 (image optimization) is half a day. After that, the mobile app would be usable for the core listing create/browse/publish flow. Phase 4 (full feature parity) is a multi-week effort.
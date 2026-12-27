# Agrilink Kenya — Mobile API Contract Map

**Date:** 2026-12-27
**Purpose:** Authoritative reference for every web API endpoint that the mobile client calls. Documents HTTP method, auth requirement, response envelope, and mobile service unwrap logic. All mobile services have been updated to match this contract.

---

## Response Envelope Conventions

The web API uses three response patterns. Mobile services must unwrap each correctly:

| Pattern | Shape | Mobile unwrap |
|---|---|---|
| Standard | `{ ok: true, data: T }` | `apiGet`/`apiPost` helpers handle automatically |
| Named-key | `{ key: T }` | Custom unwrap in service: `response.data.key` |
| Bare | `T` directly | `apiGet`/`apiPost` fallback handles automatically |

---

## Endpoint Catalog

### Discovery & Search

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/discovery-feed` | optional | `{ ok, data }` | `discovery.service.ts` | apiGet |
| GET | `/search` | optional | `{ ok, data }` | `search.service.ts:search` | apiGet |
| POST | `/search/natural-language` | optional | `{ ok, data }` | `search.service.ts:naturalLanguageSearch` | apiPost with `{ phrase }` body |

### Listings

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/listings` | optional | `{ ok, data }` | `listing.service.ts:getUserListings` | apiGet |
| POST | `/listings` | required | `{ listing }` | `listing.service.ts:createDraft` | apiPost (bare) |
| GET | `/listings/[id]` | optional | `{ listing }` | `listing.service.ts:getListing` | custom: `body.listing` |
| PATCH | `/listings/[id]` | required | `{ listing }` | `listing.service.ts:updateListing` | apiPatch (bare) |
| DELETE | `/listings/[id]` | required | `{ success }` | `listing.service.ts:deleteListing` | apiDelete |
| POST | `/listings/[id]/publish` | required | `{ ok, data }` | `listing.service.ts:publishListing` | apiPost |
| GET | `/listings/[id]/contact` | required | bare | `contact.service.ts:contactSeller` | apiPost |
| GET | `/listings/[id]/contact-preferences` | public | bare `{ telephone, whatsapp }` | `contact.service.ts:getContactPreferences` | apiGet |
| POST | `/listings/[id]/report` | required | `{ success }` | `report-modal.tsx` | apiPost |

### Categories

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/categories` | public | `{ categories: [] }` | `category.service.ts:getCategories` | custom: `body.categories` |
| GET | `/categories/[slug]` | public | `{ category }` | `category.service.ts:getCategoryBySlug` | custom: `body.category` |
| GET | `/categories/tree` | public | `{ tree: [] }` | `category.service.ts:getCategoryTree` | custom: `body.tree` |

### Geo Entities

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/counties` | public | `{ counties: [] }` | `county.service.ts:getCounties` | custom: `body.counties` |
| GET | `/geo-entities` | public | `{ entities: [] }` | `county.service.ts:getGeoEntities` | custom: `body.entities` |

### Media

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| POST | `/media/upload-url` | required | bare | `media.service.ts:getUploadUrl` | apiPost |
| POST | `/media/confirm` | required | `{ asset }` | `media.service.ts:confirmUpload` | custom: `body.asset` |
| GET | `/media` | optional | `{ media: [] }` | `media.service.ts:getMediaAssets` | custom: `body.media` |
| DELETE | `/media/[id]` | required | 204 empty | `media.service.ts:deleteMedia` | custom: treat 204 as `{ deleted: true }` |

### Payments & Credits

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| POST | `/payments/initiate` | required | bare | `payment.service.ts:initiatePayment` | apiPost |
| GET | `/payments/[id]` | required | `{ payment }` | `payment.service.ts:getPaymentStatus` | custom: `body.payment` |
| GET | `/credit-packages` | required | `{ ok, data }` | `credit-package.service.ts` | apiGet |

### Profile

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/profile/me` | required | `{ profile }` | `profile.service.ts:getMyProfile` | custom: `body.profile` |
| PATCH | `/profile/me` | required | `{ profile }` | `profile.service.ts:updateMyProfile` | custom: `body.profile` |
| GET | `/profile/me/credits/balance` | required | `{ totalRemaining }` | `profile.service.ts:getMyCreditBalance` | custom: `body.totalRemaining` |
| GET | `/profile/[username]` | optional | `{ profile, isOwner, viewMode }` | `profile.service.ts:getProfile` | custom: `body.profile` |
| GET | `/profile/[username]/overview` | required | `{ overview }` | `profile.service.ts:getProfileOverview` | custom: `body.overview` |
| GET | `/profile/[username]/public` | public | `{ profile }` | `profile.service.ts:getPublicProfile` | custom: `body.profile` |
| PATCH | `/profile/[username]` | required | bare | `profile.service.ts:updateProfile` | apiPatch |
| GET | `/profile/[username]/credits` | required | `{ credits, transactions }` | `profile.service.ts:getCredits` | custom: `body.credits` + `body.transactions` |
| GET | `/profile/[username]/credits/balance` | required | `{ totalRemaining }` | `profile.service.ts:getCreditBalance` | custom: `body.totalRemaining` |
| GET | `/profile/[username]/payments` | required | `{ payments: [] }` | `profile.service.ts:getPaymentHistory` | custom: `body.payments` |
| GET | `/profile/[username]/saved` | required | `{ listings, sellers }` | `profile.service.ts:getSavedListings` | custom: `body.listings` |
| GET | `/profile/[username]/settings` | required | `{ profile }` | `profile.service.ts:updateProfileSettings` (GET via settings route) | custom: `body.profile` |
| PATCH | `/profile/[username]/settings` | required | `{ profile }` | `profile.service.ts:updateProfileSettings` | custom: `body.profile` |
| POST | `/account/delete` | required | `{ success, details }` | `profile.service.ts:deleteAccount` | custom: `body.success` → `{ deleted }` |

### Favorites

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/favorites` | required | `{ favorites: [] }` | `interaction.service.ts:getFavorites` | custom: `body.favorites` → `{ items }` |
| POST | `/favorites` | required | `{ favorite }` | `interaction.service.ts:toggleFavorite` | custom: treat success as `{ favorited: true }` |
| DELETE | `/favorites/[listingId]` | required | `{ success }` | `interaction.service.ts:removeFavorite` | custom: `body.success` → `{ removed }` |

### Notifications

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/notifications` | required | `{ notifications: [] }` | `notification.service.ts:getNotifications` | custom: `body.notifications` → `{ items, total, hasMore }` |
| POST | `/notifications` | required | `{ success }` | `notification.service.ts:markAllNotificationsRead` | custom: `body.success` → `{ updated }` |
| GET | `/notifications/unread-count` | required | `{ count }` | `notification.service.ts:getUnreadCount` | apiGet (bare) |
| POST | `/notifications/register` | required | `{ success }` | `push-registrar.ts:registerForPushNotifications` | apiPost |
| POST | `/notifications/unregister` | required | `{ success }` | `push-registrar.ts:unregisterFromPushNotifications` | apiPost |
| PATCH | `/notifications/[id]` | required | `{ success }` | `notification.service.ts:markNotificationRead` | custom: `body.success` → `{ updated }` |

### Comments & Reactions

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/offerings/[cat]/[id]/comments` | optional | `{ ok, data }` | `interaction.service.ts:getComments` | apiGet |
| POST | `/offerings/[cat]/[id]/comments` | required | bare | `interaction.service.ts:postComment` | apiPost |
| PATCH | `/comments/[commentId]` | required | bare | `interaction.service.ts:editComment` | apiPatch |
| DELETE | `/comments/[commentId]` | required | `{ success }` | `interaction.service.ts:deleteComment` | custom: `body.success` → `{ deleted }` |
| GET | `/comments/[commentId]/replies` | optional | `{ ok, data }` | `interaction.service.ts:getReplies` | apiGet |
| PUT | `/comments/[commentId]/reaction` | required | bare | `interaction.service.ts:setCommentReaction` | apiPut |
| POST | `/comments/[commentId]/reports` | required | `{ success }` | `interaction.service.ts:reportComment` | custom: `body.success` → `{ reported }` |

### Offering Reactions & Sharing

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| GET | `/offerings/[cat]/[id]/reaction` | optional | bare | (reaction summary) | apiGet |
| PUT | `/offerings/[cat]/[id]/reaction` | required | bare | `interaction.service.ts:setOfferingReaction` | apiPut |
| POST | `/offerings/[cat]/[id]/share` | required | `{ success }` | `interaction.service.ts:shareOffering` | custom: `body.success` → `{ shared }` |

### Onboarding

| Method | Path | Auth | Response | Mobile service | Unwrap |
|---|---|---|---|---|---|
| POST | `/onboarding/simplified` | required | `{ profileId }` | `onboarding.service.ts:simplifiedOnboarding` | apiPost (bare) |
| POST | `/onboarding/listing-context` | required | `{ profileId, creditRules }` | `onboarding.service.ts:listingContextOnboarding` | apiPost (bare) |

---

## Defects Fixed (Phase 2)

| ID | Category | Fix |
|---|---|---|
| V1-V6 | Wrong HTTP verb | Changed mobile services to use correct verbs (PUT for reactions, POST for mark-all-read, POST for NL search, POST for account delete, POST to /favorites collection) |
| S1-S18 | Envelope mismatch | Added custom unwrap logic in mobile services to read correct field names from web responses |
| F1 | Field-name mismatch | Changed `ListingWithRelations.images` to `listing_image` to match web response |
| P1 | Payload mismatch | Updated report reason enum to match web schema; made description required (min 10 chars) |
| P2 | Payload mismatch | Added `{ confirm: "DELETE" }` body to account delete request |
| P3 | Payload mismatch | Changed NL search from GET `?q=` to POST `{ phrase }` |
| M1-M9 | Missing endpoints | Created 9 new web API routes: notifications register/unregister/unread-count, geo-entities, categories/[slug], categories/tree, profile/[username]/overview, profile/[username]/public, listings/[id]/contact-preferences |
| CS-2 | Missing transactions | Added `transactions` field to mobile `CreditSummary` type; `getCredits` now includes transactions from web response |
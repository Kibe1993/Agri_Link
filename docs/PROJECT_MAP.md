# Agrilink Kenya — Project Map
**Generated:** 2026-12-27
**Purpose:** Comprehensive reference of all pages, screens, components, services, and API routes

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Supabase PostgreSQL                       │
│              (single database, RLS on all tables)            │
└──────────────────┬──────────────────┬───────────────────────┘
                   │                  │
     ┌─────────────┴──────┐    ┌──────┴──────────────┐
     │   Web (Next.js 16) │    │  Mobile (Expo RN)   │
     │                    │    │                      │
     │  Server Components │    │  All Client Screens  │
     │  → services/       │    │  → services/         │
     │    → Supabase      │    │    → Axios → /api/*  │
     │  /api/* routes ────┼────┼──→ (backend for mobile)
     │  Clerk Next.js     │    │  Clerk Expo          │
     └────────────────────┘    └──────────────────────┘
```

**Key principle:** Web services talk to Supabase directly. Mobile services call web `/api/*` routes via Axios. The `/api/*` routes are the backend for mobile + webhooks + cron jobs.

---

# PART 1: WEB APP PAGES

All web pages are **Server Components** (zero `"use client"` in any `page.tsx`). Client interactivity lives in `@/components/*`.

## 1.1 Public Pages (`src/app/(public)/`)

### `/` — Landing Page
**File:** `src/app/(public)/page.tsx`
**Purpose:** Homepage — category grid, recent listings, service/institutional cards, personalized recommendations
**Components:** `ListingCard`, `ServiceCard`, `InstitutionalOfferingCard`, `Button`, `EmptyState`, `RecommendationSection`
**Services:** `category.service` → `getCategoryTree()`, `search.service` → `getRecentListings()`, `auth.service` → `getSession()`, `favorite.service` → `getFavoritedListingIds()`, `recommendation.service` → `getRecommendations()`

### `/marketplace` — Marketplace
**File:** `src/app/(public)/marketplace/page.tsx`
**Purpose:** Main marketplace with filters, sorting, pagination
**Components:** `ListingCard`, `FilterSidebar`, `PageHeader`, `EmptyState`, `Button`
**Services:** `search.service` → `searchListings()`, `category.service` → `getCategoryTree()`, `profile.service` → `getCounties()`, `auth.service`, `favorite.service`

### `/marketplace/[category]` — Category Browse
**File:** `src/app/(public)/marketplace/[category]/page.tsx`
**Purpose:** Browse listings in a specific category
**Components:** `ListingCard`
**Services:** `category.service` → `getCategoryBySlug()`, `getSubcategories()`, `search.service` → `searchListings()`, `auth.service`, `favorite.service`

### `/produce` — Fresh Produce
**File:** `src/app/(public)/produce/page.tsx` (revalidate=300)
**Purpose:** Produce-only marketplace (listing_type=produce)
**Components/Services:** Same as `/marketplace`

### `/products` — Value-Added Products
**File:** `src/app/(public)/products/page.tsx` (revalidate=300)
**Purpose:** Products-only marketplace (listing_type=products)
**Components/Services:** Same as `/marketplace`

### `/services` — Agricultural Services
**File:** `src/app/(public)/services/page.tsx`
**Purpose:** Services marketplace (queries `service_offering` table)
**Components:** `ServiceCard`, `ServiceFilterSidebar`, `PageHeader`, `EmptyState`
**Lib:** `@/lib/supabase/public`

### `/institutions` — Institutions Directory
**File:** `src/app/(public)/institutions/page.tsx`
**Purpose:** SACCOs, banks, microfinance directory (queries `organisation` table)
**Components:** `PageHeader`

### `/finance` — Financial Offerings
**File:** `src/app/(public)/finance/page.tsx`
**Purpose:** Loan/financial offerings (queries `institutional_offering` table)
**Components:** `PageHeader`, `EmptyState`, `InstitutionalFilterSidebar`, `InstitutionalOfferingCard`

### `/buyer-requests` — Buyer Requests Board
**File:** `src/app/(public)/buyer-requests/page.tsx`
**Purpose:** Public buyer requests
**Services:** `buyer-request.service` → `getPublicBuyerRequests()`, `auth.service`

### `/explore` — Explore Hub
**File:** `src/app/(public)/explore/page.tsx`
**Purpose:** Counts of produce/products/services/finance + category tree
**Components:** `PageHeader`, `EmptyState`, `Button`
**Services:** `category.service` → `getCategoryTree()`

### `/listings/[slug]` — Listing Detail
**File:** `src/app/(public)/listings/[slug]/page.tsx`
**Purpose:** Full listing detail — media, seller contact, report, owner actions, interactions, recommendations
**Components:** `ListingCardDispatcher`, `ProfileSummary`, `SellerContact`, `ReportListingModal`, `MediaGallery`, `ListingOwnerActions`, `ListingStatusBadge`, `OwnerPreviewWarning`, `FavoriteButton`, `ListingInteractionSection`, `RecommendationSection`
**Services:** `search.service` → `getListingBySlug()`, `getListingBySlugForOwner()`, `getRecentInCategory()`, `auth.service`, `favorite.service` → `isFavorited()`, `recommendation.service` → `getRecommendations()`, `behavioural.service` → `recordEvent()`

### `/listings/[slug]/edit` — Listing Edit
**File:** `src/app/(public)/listings/[slug]/edit/page.tsx` (force-dynamic)
**Purpose:** Owner-only listing edit form
**Components:** `ListingEditForm`, `ListingOwnerActions`
**Services:** `auth.service`

### `/sellers/[profileId]` — Seller Profile
**File:** `src/app/(public)/sellers/[profileId]/page.tsx`
**Purpose:** Public seller profile with their listings
**Components:** `ListingCard`, `SellerContact`
**Services:** `search.service` → `getSellerListings()`, `auth.service`, `favorite.service`

### `/suppliers/[id]` — Supplier Storefront
**File:** `src/app/(public)/suppliers/[id]/page.tsx`
**Purpose:** Supplier info + listings
**Components:** `ListingCard`
**Services:** `supplier.service` → `getSupplierStorefront()`, `auth.service`, `favorite.service`

### `/services/[id]` — Service Detail
**File:** `src/app/(public)/services/[id]/page.tsx`
**Purpose:** Service offering detail with enquiry form
**Components:** `ServiceEnquiryForm`, `MediaGallery`, `ListingInteractionSection`

### `/institutions/[id]` — Institution Detail
**File:** `src/app/(public)/institutions/[id]/page.tsx`
**Purpose:** Institution detail with offerings
**Components:** `PageHeader`, `InstitutionalOfferingCard`, `ListingInteractionSection`

### Info Pages
- `/how-it-works` — How it works guide (`InfoPage`, `FooterLinksAccordion`)
- `/pricing` — Pricing info
- `/safety` — Safety guidelines
- `/help` — Help/FAQ
- `/privacy` — Privacy policy
- `/terms` — Terms of service
- `/about` — About page (`InfoPage`)
- `/contact` — Contact page (`InfoPage`)

## 1.2 Auth Pages (`src/app/(auth)/`)

### `/sign-in` — Sign In
**File:** `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx`
**Purpose:** Clerk sign-in with redirect validation
**Components:** `ClerkSignIn`

### `/sign-up` — Sign Up
**File:** `src/app/(auth)/sign-up/[[...sign-up]]/page.tsx`
**Purpose:** Clerk sign-up
**Components:** `ClerkSignUp`

## 1.3 Onboarding

### `/onboarding` — Simplified Onboarding
**File:** `src/app/onboarding/page.tsx`
**Purpose:** Progressive onboarding form (redirects admins to `/admin`, completed profiles to `/`)
**Components:** `SimplifiedOnboardingForm`
**Services:** `profile.service` → `getCounties()`, `getProfileByClerkId()`, `geo.service` → `getGeoHierarchy()`

### `/onboarding/listing-context` — Listing Context
**File:** `src/app/onboarding/listing-context/page.tsx`
**Purpose:** First-listing context (activity + participation mode)
**Components:** `ListingContextOnboardingForm`
**Services:** `profile.service` → `getProfileByClerkId()`

## 1.4 Create Flow (`src/app/(create)/`)

### `/create` — Activity Selector
**File:** `src/app/(create)/create/page.tsx`
**Purpose:** Choose what to create (sell produce, offer services, etc.)
**Components:** `ActivitySelector`

### `/create/[activity]` — Activity Workflow
**File:** `src/app/(create)/create/[activity]/page.tsx`
**Purpose:** Activity-specific create workflow
**Components:** `ActivityWorkflowRenderer`
**Services:** `category.service` → `getCategoryTree()`, `activity-workflow.service` → `getWorkflow()`, `getAvailableActivities()`

## 1.5 Profile (`src/app/(profile)/`)

### `/profile/[username]` — Profile Overview
**File:** `src/app/(profile)/profile/[username]/page.tsx`
**Purpose:** Owner profile overview or public profile
**Components:** `ProfileOverview` (owner), `ProfilePublic` (visitor)
**Services:** `auth.service`, `profile-route.service` → `resolveProfileRoute()`, `unified-profile.service` → `getProfileOverview()`

### `/profile/[username]/posts` — My Listings
**File:** `src/app/(profile)/profile/[username]/posts/page.tsx`
**Purpose:** Listings grouped by status (draft/published/expired/paused)
**Components:** `ProfilePosts`

### `/profile/[username]/credits` — Credits
**File:** `src/app/(profile)/profile/[username]/credits/page.tsx`
**Purpose:** Credit balance + transaction history
**Components:** `ProfileCredits`
**Services:** `credit.service` → `getCredits()`, `getCreditTransactions()`

### `/profile/[username]/payments` — Payments
**File:** `src/app/(profile)/profile/[username]/payments/page.tsx`
**Purpose:** Payment history
**Components:** `ProfilePayments`
**Services:** `payment.service` → `getSellerPayments()`

### `/profile/[username]/saved` — Saved Items
**File:** `src/app/(profile)/profile/[username]/saved/page.tsx`
**Purpose:** Saved listings + saved sellers
**Components:** `ProfileSaved`
**Services:** `saved-items.service` → `getSavedItems()`

### `/profile/[username]/settings` — Settings
**File:** `src/app/(profile)/profile/[username]/settings/page.tsx`
**Purpose:** Profile settings
**Components:** `ProfileSettings`
**Services:** `profile.service` → `getProfileByClerkId()`

### `/profile/[username]/verification` — Verification
**File:** `src/app/(profile)/profile/[username]/verification/page.tsx`
**Purpose:** Verification submissions history
**Components:** `ProfileVerification`

### `/profile/[username]/subscriptions` — Subscriptions
**File:** `src/app/(profile)/profile/[username]/subscriptions/page.tsx`
**Purpose:** Subscription history
**Components:** `ProfileSubscriptions`

### `/profile/[username]/messages` — Messages
**File:** `src/app/(profile)/profile/[username]/messages/page.tsx`
**Purpose:** Messages inbox
**Components:** `ProfileMessages`

## 1.6 Admin (`src/app/(admin)/`)

All admin pages are Server Components with `force-dynamic` and use `admin.service` + `auth.service` + `@/lib/permissions`.

| Route | Purpose | Key Services |
|---|---|---|
| `/admin` | Dashboard — stats, alerts, recent activity | `admin.service` → `getAdminOverviewStats()`, `getAdminAuditLog()` |
| `/admin/users` | User management table | `admin.service` → `getAdminUsers()` |
| `/admin/users/[id]` | User detail — role, listings, payments, audit | `admin.service` → `getAdminUserDetail()`, Clerk `clerkClient` |
| `/admin/listings` | Listings management | `admin.service` → `getAdminListings()` |
| `/admin/listings/[id]` | Listing detail — status, payment, history, moderation | `admin.service` → `getAdminListingDetail()` |
| `/admin/moderation` | Moderation queue | `moderation.service` → `getModerationQueue()` |
| `/admin/comments/reports` | Comment moderation | `CommentModerationQueue` |
| `/admin/payments` | Payments table + revenue | `admin.service` → `getAdminPayments()` |
| `/admin/reports` | Filed reports | `admin.service` → `getAdminReports()` |
| `/admin/tickets` | Support tickets | `admin.service` → `getAdminTickets()` |
| `/admin/subscriptions` | Subscriptions + credits | `admin.service` → `getAdminSubscriptions()`, `getAdminCredits()` |
| `/admin/pricing` | Pricing config editor | `admin.service` → `getAdminPricingConfig()`, `pricing-rule.service` → `listPricingRules()` |
| `/admin/credit-packages` | Credit package management | `credit-package.service`, `pricing-bracket.service` → `listBrackets()` |
| `/admin/verification` | Verification review queue | `admin-verification.service` → `getPendingSubmissions()`, `getVerificationStats()` |
| `/admin/organisations` | Organisations table | `admin.service` → `getAdminOrganisations()` |
| `/admin/analytics` | Marketplace analytics | `admin.service` → `getAdminMarketplaceAnalytics()`, `analytics.service` → `getAnalyticsOverview()` |
| `/admin/services` | Service offerings management | `admin.service` → `getAdminServiceOfferings()` |
| `/admin/institutional-offerings` | Institutional offerings | `admin.service` → `getAdminInstitutionalOfferings()` |
| `/admin/recommendation-weights` | Recommendation weight config | `recommendation-weight.service` → `getWeights()` |
| `/admin/category-relationships` | Category relationship manager | `category-relationship.service` → `getAllRelationships()` |
| `/admin/category-mappings` | Category→bracket mapping | `category-mapping.service` → `listMappings()`, `pricing-bracket.service` → `listBrackets()` |
| `/admin/token-rates` | Token rate management | `pricing-bracket.service` → `listAllTokenRates()` |
| `/admin/pricing-brackets` | Pricing bracket management | `pricing-bracket.service` → `listBrackets()` |
| `/admin/geo` | Geo hierarchy management | `geo.service` → `getGeoHierarchy()` |
| `/admin/audit` | Audit log viewer | `admin.service` → `getAdminAuditLog()` |
| `/admin/audit/integration` | Integration audit report | `integration-audit.service` → `getAuditResults()` |
| `/admin/audit/alignment` | UI/backend alignment audit | `alignment-audit.service` → `getAlignmentResults()` |

---

# PART 2: WEB API ROUTES (`src/app/api/`)

## 2.1 Listings
| Route | Methods | Purpose |
|---|---|---|
| `/api/listings` | POST | Create listing draft |
| `/api/listings/[id]` | GET, PATCH, DELETE | Get/update/delete listing |
| `/api/listings/[id]/publish` | POST | Publish listing (server-side, payment-aware) |
| `/api/listings/[id]/report` | POST | Report listing |
| `/api/listings/[id]/contact` | POST | Contact seller |
| `/api/listings/[id]/contact-preferences` | GET | Get contact preferences |
| `/api/listings/[id]/images` | — | Image management |
| `/api/listings/[id]/images/[imageId]` | PATCH, DELETE | Update/delete image |
| `/api/listings/[id]/view` | — | Record view |
| `/api/listings/[id]/renew` | — | Renew listing |
| `/api/listings/[id]/pause` | — | Pause listing |
| `/api/listings/[id]/mark-sold` | — | Mark as sold |
| `/api/listings/[id]/reactivate` | — | Reactivate listing |
| `/api/listings/[id]/confirm-availability` | — | Confirm availability |

## 2.2 Search & Discovery
| Route | Methods | Purpose |
|---|---|---|
| `/api/search` | GET | Search listings |
| `/api/search/natural-language` | POST | NL search |
| `/api/discovery-feed` | GET | Personalized discovery feed |
| `/api/recommendations` | GET | Get recommendations |
| `/api/recommendations/[id]/feedback` | POST | Recommendation feedback |
| `/api/saved-searches` | GET, POST | List/create saved searches |
| `/api/saved-searches/[id]` | PATCH, DELETE | Update/delete saved search |
| `/api/saved-searches/[id]/matches` | GET | Get matching listings |

## 2.3 Profile & Account
| Route | Methods | Purpose |
|---|---|---|
| `/api/profile/me` | GET, PATCH | Get/update own profile |
| `/api/profile/me/listings` | GET | Own listings |
| `/api/profile/me/credits/balance` | GET | Credit balance |
| `/api/profile/[username]` | GET | Profile composite |
| `/api/profile/[username]/overview` | GET | Profile overview stats |
| `/api/profile/[username]/public` | GET | Public profile |
| `/api/profile/[username]/settings` | GET, PATCH | Settings |
| `/api/profile/[username]/posts` | GET | User's posts |
| `/api/profile/[username]/credits` | GET | Credits + transactions |
| `/api/profile/[username]/credits/balance` | GET | Credit balance |
| `/api/profile/[username]/credits/purchase` | POST | Purchase credits |
| `/api/profile/[username]/payments` | GET | Payment history |
| `/api/profile/[username]/saved` | GET | Saved items |
| `/api/profile/[username]/saved/sellers/[sellerId]` | — | Saved seller toggle |
| `/api/profile/[username]/subscriptions` | GET | Subscriptions |
| `/api/profile/[username]/verification` | GET | Verification status |
| `/api/profile/[username]/verification/submissions` | POST | Submit verification |
| `/api/profile/username-availability` | GET | Check username |
| `/api/profile/onboarding` | POST | Submit onboarding |
| `/api/profile/image/upload` | POST | Upload profile image |
| `/api/profile/image/upload-url` | POST | Presigned upload URL |
| `/api/profile/image/confirm` | POST | Confirm upload |
| `/api/account/delete` | POST | Delete account |

## 2.4 Media
| Route | Methods | Purpose |
|---|---|---|
| `/api/media` | GET | List media |
| `/api/media/upload-url` | POST | Presigned upload URL |
| `/api/media/confirm` | POST | Confirm upload |
| `/api/media/[id]` | PATCH, DELETE | Update/delete media |
| `/api/media/reorder` | PATCH | Reorder media |
| `/api/media/cleanup-pending` | POST | Cleanup pending |

## 2.5 Interactions (Comments, Reactions, Shares)
| Route | Methods | Purpose |
|---|---|---|
| `/api/offerings/[category]/[offeringId]/comments` | GET, POST | List/create comments |
| `/api/offerings/[category]/[offeringId]/reaction` | GET, PUT | Get/set reaction |
| `/api/offerings/[category]/[offeringId]/share` | POST | Share |
| `/api/comments/[commentId]` | PATCH, DELETE | Edit/delete comment |
| `/api/comments/[commentId]/replies` | GET, POST | List/create replies |
| `/api/comments/[commentId]/reaction` | PUT | Set comment reaction |
| `/api/comments/[commentId]/reports` | POST | Report comment |

## 2.6 Favorites
| Route | Methods | Purpose |
|---|---|---|
| `/api/favorites` | GET, POST | List/add favorites |
| `/api/favorites/[listingId]` | DELETE | Remove favorite |

## 2.7 Notifications
| Route | Methods | Purpose |
|---|---|---|
| `/api/notifications` | GET, POST | List / mark-all-read |
| `/api/notifications/[id]` | PATCH, DELETE | Mark read / delete |
| `/api/notifications/unread-count` | GET | Unread count |
| `/api/notifications/register` | POST | Register push token |
| `/api/notifications/unregister` | POST | Unregister push token |

## 2.8 Payments
| Route | Methods | Purpose |
|---|---|---|
| `/api/payments/initiate` | POST | M-Pesa STK push |
| `/api/payments/callback` | POST | Daraja callback webhook |
| `/api/payments/[id]` | GET | Payment status |

## 2.9 Posts & Classification
| Route | Methods | Purpose |
|---|---|---|
| `/api/posts/create` | POST | Create post (with classification) |
| `/api/posts/[id]/reclassify` | POST | Reclassify |
| `/api/commercial-classification/preview` | POST | Preview classification |

## 2.10 Buyer Requests
| Route | Methods | Purpose |
|---|---|---|
| `/api/buyer-requests` | GET, POST | List/create |
| `/api/buyer-requests/public` | GET | Public board |
| `/api/buyer-requests/[id]` | GET, PATCH | Get/update |
| `/api/buyer-requests/[id]/renew` | POST | Renew |
| `/api/buyer-requests/[id]/fulfill` | POST | Mark fulfilled |
| `/api/buyer-requests/[id]/pause` | POST | Pause |

## 2.11 Other Routes
| Route | Methods | Purpose |
|---|---|---|
| `/api/categories` | GET | List categories |
| `/api/categories/tree` | GET | Category tree |
| `/api/categories/[slug]` | GET | Category by slug |
| `/api/counties` | GET | List counties |
| `/api/geo-entities` | GET | Geo entities |
| `/api/credit-packages` | GET | Eligible packages |
| `/api/onboarding/simplified` | POST | Simplified onboarding |
| `/api/onboarding/listing-context` | POST | Listing context onboarding |
| `/api/verification/create` | POST | Verification submission |
| `/api/behavioural/events` | POST | Behavioural event |
| `/api/service-offerings` | GET, POST | Service offerings |
| `/api/institutional-offerings` | GET, POST | Institutional offerings |
| `/api/service-enquiry` | POST | Service enquiry |
| `/api/organisations` | GET, POST | Organisations |
| `/api/organisations/[id]` | GET, PATCH | Organisation detail |
| `/api/organisations/[id]/members` | GET, POST, DELETE | Members |
| `/api/pricing-brackets` | GET, POST | Pricing brackets |
| `/api/category-mappings` | GET, POST | Category mappings |

## 2.12 Admin API (`/api/admin/*`)
| Route | Purpose |
|---|---|
| `/api/admin/overview` | Overview stats |
| `/api/admin/users` | List users |
| `/api/admin/users/[id]/role` | Change role |
| `/api/admin/users/[id]/suspend` | Suspend user |
| `/api/admin/users/[id]/reactivate` | Reactivate user |
| `/api/admin/payments` | List payments |
| `/api/admin/payments/[id]/refund` | Refund payment |
| `/api/admin/reports` | List reports |
| `/api/admin/tickets` | List tickets |
| `/api/admin/audit-log` | Audit log |
| `/api/admin/pricing` | Pricing config |
| `/api/admin/categories` | Category CRUD |
| `/api/admin/categories/[id]/attributes` | Attributes CRUD |
| `/api/admin/category-relationships` | Category relationships |
| `/api/admin/recommendation-weights` | Recommendation weights |
| `/api/admin/geo` | Geo management |
| `/api/admin/moderation/queue` | Moderation queue |
| `/api/admin/moderation/[listingId]/decision` | Listing moderation decision |
| `/api/admin/moderation/services/[offeringId]/decision` | Service moderation |
| `/api/admin/moderation/institutional/[offeringId]/decision` | Institutional moderation |
| `/api/admin/comments/reports` | Comment reports |
| `/api/admin/comments/[commentId]/decision` | Comment decision |
| `/api/admin/services/[id]/suspend` | Suspend service |
| `/api/admin/institutional-offerings/[id]/suspend` | Suspend institutional |
| `/api/admin/verification/[id]/review` | Review verification |
| `/api/admin/analytics/recommendations` | Recommendation analytics |
| `/api/admin/analytics/saved-searches` | Saved search analytics |
| `/api/admin/audit/integration` | Integration audit |
| `/api/admin/audit/alignment` | Alignment audit |

## 2.13 Cron Jobs
| Route | Schedule | Purpose |
|---|---|---|
| `/api/cron/listing-expiry` | 0 * * * * | Expire listings past duration |
| `/api/cron/behavioural-decay` | 0 2 * * * | Decay behavioural scores |
| `/api/cron/reconcile-interaction-counters` | */15 * * * * | Reconcile comment/reaction counters |
| `/api/cron/cleanup-storage-orphans` | 0 3 * * 0 | Cleanup orphaned storage |
| `/api/cron/reconcile-payments` | */5 * * * * | Reconcile pending payments |
| `/api/cron/match-saved-searches` | 0 */6 * * * | Match saved searches to new listings |

---

# PART 3: WEB COMPONENTS (`src/components/`)

## 3.1 Layout / Shell
| Component | Client? | Purpose |
|---|---|---|
| `site-header.tsx` | Yes | Top navigation bar |
| `site-footer.tsx` | No | Footer |
| `footer-links-accordion.tsx` | Yes | Footer collapsible links |
| `dashboard-nav.tsx` | Yes | Admin dashboard nav |
| `shell/bottom-nav.tsx` | Yes | Mobile bottom nav |
| `shell/create-shell.tsx` | Yes | Create flow shell |
| `clerk-auth.tsx` | Yes | Clerk SignIn/SignUp wrappers |
| `service-worker-register.tsx` | Yes | PWA service worker |

## 3.2 Cards
| Component | Client? | Purpose | Uses |
|---|---|---|---|
| `listing-card.tsx` | No | Listing card wrapper | `ListingCardDispatcher` |
| `cards/listing-card-dispatcher.tsx` | No | Dispatches to type-specific card | `ProduceCard`, `ProductsCard`, `ServiceCard`, `InstitutionalOfferingCard` |
| `cards/produce-card.tsx` | No | Produce listing card | `CardShell`, `FavoriteButton`, `VerificationIndicator` |
| `cards/products-card.tsx` | No | Products listing card | `CardShell`, `FavoriteButton`, `VerificationIndicator`, `StatusBadge` |
| `service-card.tsx` | No | Service offering card | `CardShell`, `VerificationIndicator` |
| `institutional-offering-card.tsx` | No | Institutional offering card | `CardShell`, `VerificationIndicator` |

## 3.3 Interactions (`interaction/`) — All Client
| Component | Purpose |
|---|---|
| `listing-interaction-section.tsx` | Full interaction section (comments + reactions + share) |
| `comment-section.tsx` | Comment section container |
| `comment-list.tsx` | Comment list |
| `comment-item.tsx` | Single comment |
| `comment-composer.tsx` | Comment input |
| `comment-moderation-queue.tsx` | Admin moderation queue |
| `reply-thread.tsx` | Reply thread |
| `reaction-row.tsx` | Reaction row |
| `reaction-button.tsx` | Single reaction button |
| `share-button.tsx` | Share button |
| `report-comment-modal.tsx` | Report comment modal |
| `load-more.tsx` | Load more button |

## 3.4 Media
| Component | Client? | Purpose |
|---|---|---|
| `media-gallery.tsx` | Yes | Full media gallery |
| `media-uploader.tsx` | Yes | Media uploader |
| `listing-media-manager.tsx` | Yes | Listing media manager |
| `listing-file-picker.tsx` | Yes | File picker |

## 3.5 Listing / Posting
| Component | Client? | Purpose | Uses |
|---|---|---|---|
| `listing-owner-actions.tsx` | Yes | Owner actions (edit/delete/pause/renew) | — |
| `publish-button.tsx` | Yes | Publish button | — |
| `report-listing-modal.tsx` | Yes | Report listing modal | — |
| `favorite-button.tsx` | Yes | Favorite toggle | — |
| `seller-contact.tsx` | No | Seller contact info | — |
| `minimal-post-form.tsx` | Yes | Quick post form | — |
| `classification-preview.tsx` | Yes | Commercial classification preview | `CommercialClassificationBadge` |
| `activity-workflow-renderer.tsx` | Yes | Renders create workflow | `MinimalPostForm`, `MediaUploader`, `ClassificationPreview`, `PaymentConfirmation` |
| `activity-selector.tsx` | Yes | Activity selection grid | — |
| `listing-wizard/wizard.tsx` | Yes | Multi-step listing wizard | `CategoryAttributeForm`, `MediaUploader`, `ListingCardDispatcher` |
| `category-attribute-form.tsx` | Yes | Category attribute form | — |

## 3.6 Onboarding
| Component | Client? | Purpose |
|---|---|---|
| `simplified-onboarding-form.tsx` | Yes | Simplified onboarding form |
| `listing-context-onboarding-form.tsx` | Yes | Listing context onboarding |
| `progressive-info-collector.tsx` | Yes | Progressive info collector |

## 3.7 Profile (`profile/`)
| Component | Client? | Purpose |
|---|---|---|
| `profile-shell.tsx` | Yes | Profile shell wrapper |
| `profile-nav.tsx` | Yes | Profile navigation |
| `profile-overview.tsx` | No | Owner overview |
| `profile-public.tsx` | No | Public profile view |
| `profile-posts.tsx` | No | Owner's posts |
| `profile-saved.tsx` | No | Saved items |
| `profile-credits.tsx` | No | Credits view |
| `profile-payments.tsx` | No | Payments view |
| `profile-settings.tsx` | Yes | Settings form |
| `profile-verification.tsx` | No | Verification view |

## 3.8 Admin (`admin/`) — All Client
| Component | Purpose |
|---|---|
| `admin-action-button.tsx` | Suspend/reactivate/refund button |
| `role-selector.tsx` | Role selector |
| `pricing-edit-field.tsx` | Pricing edit field |
| `pricing-bracket-management.tsx` | Pricing bracket management |
| `token-rate-management.tsx` | Token rate management |
| `category-mapping-management.tsx` | Category mapping management |
| `audit-log-panel.tsx` | Audit log panel |

## 3.9 UI Primitives (`ui/`)
| Component | Client? | Purpose |
|---|---|---|
| `button.tsx` | No | Button primitive |
| `modal.tsx` | Yes | Modal |
| `bottom-sheet.tsx` | Yes | Bottom sheet |
| `tabs.tsx` | Yes | Tabs |
| `toast.tsx` | Yes | Toast |
| `toast-provider.tsx` | Yes | Toast provider |
| `search-field.tsx` | Yes | Search field (with NL search) |
| `form-field.tsx` | No | Form field |
| `empty-state.tsx` | No | Empty state |
| `page-header.tsx` | No | Page header |
| `profile-summary.tsx` | No | Profile summary |
| `verification-indicator.tsx` | No | Verification indicator |

## 3.10 Filters
| Component | Client? | Purpose |
|---|---|---|
| `filter-sidebar.tsx` | Yes | Marketplace filter sidebar |
| `institutional-filter-sidebar.tsx` | Yes | Institutional filter sidebar |
| `service-filter-sidebar.tsx` | Yes | Service filter sidebar |
| `nl-search-input.tsx` | Yes | NL search input |
| `interpreted-filters-display.tsx` | No | Interpreted filters display |

## 3.11 Recommendations
| Component | Client? | Purpose | Uses |
|---|---|---|---|
| `recommendations/recommendation-section.tsx` | No | Recommendation section | `ListingCardDispatcher` |
| `recommendations/recommendation-click-link.tsx` | Yes | Click tracking link | — |
| `recommendation-weight-config.tsx` | Yes | Weight config (admin) | — |

---

# PART 4: WEB SERVICES (`src/services/`)

All web services talk to **Supabase directly** (via `@/lib/supabase/*`), NOT to `/api/*` routes.

| Service | Key Methods | Used By |
|---|---|---|
| `auth.service.ts` | `getSession()` | Nearly all pages |
| `profile.service.ts` | `getCounties()`, `getProfileByClerkId()`, `getProfileByUsername()`, `updateProfile()` | Profile, onboarding, marketplace |
| `search.service.ts` | `searchListings()`, `getRecentListings()`, `getListingBySlug()`, `getSellerListings()` | Public pages, listing detail |
| `nl-search.service.ts` | Natural language search | NL search API |
| `discovery-feed.service.ts` | Discovery feed | Discovery API |
| `recommendation.service.ts` | `getRecommendations()`, `getSecondarySuggestions()` | Home, listing detail |
| `category.service.ts` | `getCategoryTree()`, `getCategoryBySlug()`, `getSubcategories()` | Many pages |
| `favorite.service.ts` | `isFavorited()`, `getFavoritedListingIds()` | Public pages |
| `saved-items.service.ts` | `getSavedItems()` | Profile saved |
| `saved-search.service.ts` | Saved search CRUD, `drainMatchQueue()` | Saved searches API |
| `credit.service.ts` | `getCredits()`, `getCreditTransactions()` | Profile credits |
| `payment.service.ts` | `getSellerPayments()`, initiate, callback | Profile payments, payments API |
| `listing.service.ts` | Listing CRUD, publish, renew, pause, mark-sold | Listings API |
| `media.service.ts` | Media upload/confirm/delete/reorder | Media API |
| `behavioural.service.ts` | `recordEvent()` | Listing detail, behavioural API |
| `admin.service.ts` | `getAdminOverviewStats()`, `getAdminUsers()`, `getAdminListings()`, etc. | All admin pages |
| `moderation.service.ts` | `getModerationQueue()`, decisions | Admin moderation |
| `comment.service.ts` | Comment CRUD | Comments API |
| `reaction.service.ts` | Reaction ops | Reactions API |
| `notification.service.ts` | Notification CRUD (with pagination) | Notifications API |
| `buyer-request.service.ts` | `getPublicBuyerRequests()`, CRUD | Buyer-requests page/API |
| `onboarding.service.ts` | Onboarding CRUD | Onboarding API |
| `activity-workflow.service.ts` | `getWorkflow()`, `getAvailableActivities()` | Create page |
| `geo.service.ts` | `getGeoHierarchy()` | Onboarding, admin geo |
| `pricing-bracket.service.ts` | `listBrackets()`, `listAllTokenRates()` | Admin pricing |
| `commercial-classification.service.ts` | Classification | Classification API |

---

# PART 5: MOBILE APP SCREENS

## 5.1 Tab Screens (`mobile/src/app/(tabs)/`)

### Home — `/(tabs)/index.tsx`
**Purpose:** Brand header, search bar, category grid, recommendations, recent listings feed
**Components:** `ListingCard`, `EmptyState`, `ErrorState`, `LoadingState`
**Hooks:** `useHomeFeed`, `useRecommendations`, `useRecommendationFeedback`
**Services (via hooks):** `discovery-feed.service`, `search.service`, `recommendation.service`

### Search — `/(tabs)/search.tsx`
**Purpose:** Text search, NL search mode, sort, filters, save search
**Components:** `ListingCard`, `EmptyState`, `ErrorState`, `LoadingState`
**Hooks:** `useSearch`, `useCreateSavedSearch`
**Lib:** `@/lib/search/filter-store`

### Marketplace — `/(tabs)/marketplace.tsx`
**Purpose:** All listings with sort options and infinite scroll
**Components:** `ListingCard`, `EmptyState`, `ErrorState`, `LoadingState`
**Hooks:** `useSearch`

### Create — `/(tabs)/create.tsx`
**Purpose:** Listing type selection (produce/products/services/institutions)
**Hooks:** `useOnboardingGate`

### Notifications — `/(tabs)/notifications.tsx`
**Purpose:** Notifications list, mark read, push registration, deep links
**Hooks:** `useNotifications`, `useMarkNotificationRead`, `useMarkAllNotificationsRead`, `useUnreadNotificationCount`
**Lib:** `@/lib/device/push-registrar`, `@/lib/device/deep-linking`

### Profile — `/(tabs)/profile.tsx`
**Purpose:** Avatar, info, menu links (listings, credits, payments, saved, settings, verification, subscriptions), admin link, logout
**Hooks:** `useMyProfile`, `useMyCreditBalance`, `useCounties`

## 5.2 Auth Screens (`mobile/src/app/(auth)/`)

### Sign In — `/(auth)/sign-in.tsx`
**Purpose:** Clerk native sign-in (`AuthView mode="signIn"`)

### Sign Up — `/(auth)/sign-up.tsx`
**Purpose:** Clerk native sign-up (`AuthView mode="signUp"`)

## 5.3 Onboarding (`mobile/src/app/(onboarding)/`)

### Profile — `/(onboarding)/profile.tsx`
**Purpose:** Simplified onboarding — capabilities, account type, county, locality
**Hooks:** `useCounties`, `useLocalities`, `useSimplifiedOnboarding`

### First Listing — `/(onboarding)/first-listing.tsx`
**Purpose:** First-listing context — activity + participation mode
**Hooks:** `useCompleteListingContext`

## 5.4 Listing & Create

### Listing Detail — `/listing/[id].tsx`
**Purpose:** Media gallery, price, seller, contact, reactions, comments, recommendations, owner actions, payment
**Components:** `ListingCard`, `MediaGallery`, `ContactActions`, `DetailActions`, `ModerationOutcome`, `ReactionBar`, `CommentThread`, `EmptyState`, `ErrorState`, `LoadingState`
**Hooks:** `useListing`, `usePublishListing`, `useRenewListing`, `usePauseListing`, `useMarkListingSold`, `useReactivateListing`, `useInitiatePayment`, `useRecommendations`, `useBehaviouralTracking`, `useOfferingReactionState`

### Create Wizard — `/create/[step].tsx`
**Purpose:** 4-step create wizard — details, category, pricing, media
**Components:** `Button`, `WizardProgress`, `MediaStep`, `UnitPicker`, `SelectPicker`
**Hooks:** `useCategories`, `useCreateDraft`, `useCounties`, `useLocalities`

### Publish — `/create/publish.tsx`
**Purpose:** Review summary, choose payment method, poll payment status
**Components:** `Button`, `PublishSummary`
**Hooks:** `useListing`, `usePublishListing`, `usePaymentStatus`

## 5.5 Category & Search

### Category Browse — `/category/[slug].tsx`
**Purpose:** Category info + listings in category
**Hooks:** `useSearch`, `useCategoryBySlug`

### Search Filters — `/search-filters.tsx` (modal)
**Purpose:** Full filter screen — category, county, locality, price, seller type, condition, radius, attributes
**Hooks:** `useCategories`, `useCategoryBySlug`, `useCounties`, `useLocalities`
**Lib:** `@/lib/search/filter-store`, `@/lib/device/geo-service`

## 5.6 Produce / Products
- `/produce.tsx` — Produce listings with infinite scroll (`useSearch`)
- `/products.tsx` — Products listings (`useSearch`)

## 5.7 Services / Institutions / Finance
- `/services/index.tsx` — Service offerings list
- `/services/[id].tsx` — Service offering detail
- `/institutions/index.tsx` — Institutional offerings list
- `/institutions/[id].tsx` — Institutional offering detail (opens external URL)
- `/finance.tsx` — Financial offerings list

## 5.8 Buyer Requests
- `/buyer-requests.tsx` — Public + own buyer requests with renew

## 5.9 Sellers / Suppliers
- `/sellers/[profileId].tsx` — Public seller profile
- `/suppliers/[id].tsx` — Supplier detail

## 5.10 Profile Sub-Screens
| Route | Purpose | Hooks |
|---|---|---|
| `/profile/edit` | Edit profile (name, phone, county, image) | `useMyProfile`, `useUpdateMyProfile`, `useCounties` |
| `/profile/listings` | My listings with actions | `useDeleteListing`, `usePublishListing` |
| `/profile/listings/[id]/edit` | Edit listing | `useListing`, `useUpdateListing` |
| `/profile/saved` | Saved listings | `useSavedListings`, `useRemoveFavorite` |
| `/profile/credits` | Credits summary + transactions | `useCredits`, `useCreditBalance` |
| `/profile/credits/purchase` | Buy credits (M-Pesa) | `useInitiatePayment`, `usePaymentStatus`, `useCreditPackages` |
| `/profile/payments` | Payment history | `usePaymentHistory` |
| `/profile/settings` | Notification/contact preferences | `useProfile` |
| `/profile/settings/delete` | Delete account | — |
| `/profile/verification` | Verification history | `useMyProfile` |
| `/profile/subscriptions` | Subscriptions + purchase | `useMyProfile`, `useInitiatePayment` |

---

# PART 6: MOBILE SERVICES (`mobile/src/services/`)

All mobile services use `apiGet`/`apiPost`/`apiPatch`/`apiPut`/`apiDelete` from `@/lib/api/api-client` and `endpoints` from `@/lib/api/endpoints.ts`.

| Service | Key Methods | API Endpoints |
|---|---|---|
| `listing.service.ts` | `createDraft`, `updateListing`, `deleteListing`, `getListing`, `publishListing`, `renewListing`, `pauseListing`, `markListingSold`, `reactivateListing`, `searchListings` | `POST /listings`, `PATCH /listings/[id]`, `DELETE /listings/[id]`, `GET /listings/[id]`, `POST /listings/[id]/publish`, `POST /listings/[id]/renew`, etc. |
| `profile.service.ts` | `getMyProfile`, `updateProfile`, `getPublicProfile`, `uploadProfileImage`, `getCredits`, `getSavedListings` | `GET /profile/me`, `PATCH /profile/me`, `GET /profile/[username]`, `POST /profile/image/upload`, etc. |
| `interaction.service.ts` | `getComments`, `postComment`, `toggleFavorite`, `getOfferingReactionSummary` | `/offerings/[cat]/[id]/comments`, `/favorites`, `/offerings/[cat]/[id]/reaction` |
| `media.service.ts` | `getUploadUrl`, `confirmUpload`, `uploadMedia`, `setPrimaryMedia` | `/media/upload-url`, `/media/confirm`, `/media/[id]` |
| `notification.service.ts` | `getNotifications`, `markNotificationRead`, `getUnreadCount` | `/notifications`, `/notifications/[id]`, `/notifications/unread-count` |
| `saved-search.service.ts` | `getSavedSearches`, `createSavedSearch`, `updateSavedSearch`, `deleteSavedSearch` | `/saved-searches`, `/saved-searches/[id]` |
| `behavioural.service.ts` | `trackEvent`, `trackEventVoid` | `POST /behavioural/events` |
| `recommendation.service.ts` | `getRecommendations`, `submitRecommendationFeedback` | `GET /recommendations`, `POST /recommendations/[id]/feedback` |
| `search.service.ts` | `search`, `naturalLanguageSearch` | `GET /search`, `POST /search/natural-language` |
| `discovery-feed.service.ts` | `getDiscoveryFeed` | `GET /discovery-feed` |
| `payment.service.ts` | `initiatePayment`, `getPaymentStatus` | `POST /payments/initiate`, `GET /payments/[id]` |
| `onboarding.service.ts` | `simplifiedOnboarding`, `listingContextOnboarding` | `POST /onboarding/simplified`, `POST /onboarding/listing-context` |
| `category.service.ts` | `getCategories`, `getCategoryBySlug`, `getCategoryTree` | `/categories`, `/categories/[slug]`, `/categories/tree` |
| `county.service.ts` | `getCounties`, `getLocalities` | `/counties`, `/geo-entities` |
| `buyer-request.service.ts` | `getMyBuyerRequests`, `renewBuyerRequest` | `/buyer-requests`, `/buyer-requests/[id]/renew` |
| `contact.service.ts` | `contactSeller`, `getContactPreferences` | `/listings/[id]/contact`, `/listings/[id]/contact-preferences` |
| `credit-package.service.ts` | `getEligibleCreditPackages` | `/credit-packages` |

---

# PART 7: MOBILE COMPONENTS (`mobile/src/components/`)

| Component | Purpose |
|---|---|
| `primitives/button.tsx` | Button primitive |
| `primitives/card.tsx` | Card primitive |
| `primitives/states.tsx` | `EmptyState`, `ErrorState`, `LoadingState` |
| `primitives/offline-banner.tsx` | Offline banner |
| `composite/listing-card.tsx` | Listing card |
| `composite/media-gallery.tsx` | Media gallery |
| `composite/media-manager.tsx` | Media manager (upload/delete/reorder) |
| `composite/comment-thread.tsx` | Comment thread |
| `create/wizard-progress.tsx` | Wizard progress indicator |
| `create/media-step.tsx` | Media upload step |
| `create/unit-picker.tsx` | Unit picker (kg/bag/crate) |
| `create/select-picker.tsx` | Select picker (modal) |
| `create/publish-summary.tsx` | Publish summary |
| `listing/detail-actions.tsx` | Listing detail actions (edit/report) |
| `listing/reaction-bar.tsx` | Like/dislike reaction bar |
| `listing/contact-actions.tsx` | Contact seller (call/WhatsApp) |
| `profile/credit-summary.tsx` | Credit summary card |
| `profile/payment-status-poller.tsx` | Polls payment status |

---

# PART 8: KEY ARCHITECTURAL NOTES

1. **Web pages are ALL Server Components.** Zero `"use client"` in any `page.tsx`. Client interactivity is in `@/components/*`.

2. **Web services bypass `/api/*` routes** — they query Supabase directly. The `/api/*` routes exist for the **mobile app** + **webhooks** + **cron jobs**.

3. **Mobile services are the API client layer** — they call web `/api/*` routes via Axios using the endpoint map in `@/lib/api/endpoints.ts`.

4. **Mobile screens use TanStack Query hooks** (`@/lib/query/hooks/*`) which wrap the services.

5. **Auth:** Web uses Clerk Next.js (`@clerk/nextjs/server`). Mobile uses Clerk Expo (`@clerk/expo`) with native `AuthView`. Admin role in Clerk `publicMetadata.role`.

6. **Payments:** M-Pesa (Daraja) — `POST /api/payments/initiate` (STK push), `POST /api/payments/callback` (webhook). Mobile polls `GET /api/payments/[id]`.

7. **Profile routing:** Web `(profile)/profile/[username]` uses `profile-route.service` to resolve owner vs public. Mobile has flat profile sub-screens.

8. **198 database migrations** in `supabase/migrations/`. All tables have RLS. `numeric(12,2)` for money. `timestamptz` for timestamps.

9. **9 cron jobs** in `vercel.json` — listing expiry, behavioural decay, interaction counter reconciliation, storage cleanup, payment reconciliation, saved search matching.

10. **Design tokens** in `src/styles/tokens.css`. CSS Modules only — no Tailwind. No hardcoded hex/rgb in component CSS.
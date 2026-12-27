# Mobile Onboarding Parity — 27 December 2026

This document verifies that the mobile onboarding flow matches the web onboarding flow end-to-end.

## Onboarding Flow Comparison

### Web Flow

```
Sign up → Clerk creates user → Webhook creates profile row
→ /onboarding (SimplifiedOnboardingForm)
  → POST /api/onboarding/simplified
  → Profile updated: profile_completed=true
  → Redirect to /onboarding/listing-context
→ /onboarding/listing-context (ListingContextOnboardingForm)
  → POST /api/onboarding/listing-context
  → Profile updated: first_listing_onboarding_completed=true
  → Redirect to / (home)
```

### Mobile Flow (After NF-02 Fix)

```
Sign up → Clerk creates user → Webhook creates profile row
→ Gate on /(tabs)/create checks profile_completed
  → profile_completed is false (default) → redirect to /(onboarding)/profile
→ /(onboarding)/profile (ProfileOnboardingScreen)
  → POST /api/onboarding/simplified
  → Profile updated: profile_completed=true
  → Clerk metadata updated: profile_completed=true
  → Navigate to /(onboarding)/first-listing
→ /(onboarding)/first-listing (FirstListingOnboardingScreen)
  → POST /api/onboarding/listing-context
  → Profile updated: first_listing_onboarding_completed=true
  → Clerk metadata updated: first_listing_onboarding_completed=true
  → Navigate to /(tabs)/create
```

## Fixes Applied

### 1. Clerk Metadata Sync (Web-side)

**File:** `src/services/onboarding.service.ts`

- `completeSimplifiedOnboarding`: After updating the profile in Supabase, now also calls `clerkClient().users.updateUser(clerkUserId, { publicMetadata: { profile_completed: true } })`.
- `completeListingContextOnboarding`: After updating the profile in Supabase, now also calls `clerkClient().users.updateUser(clerkUserId, { publicMetadata: { first_listing_onboarding_completed: true } })`.

Both use best-effort pattern: if the Clerk API call fails, a warning is logged but the onboarding still succeeds.

### 2. Session Restore Default (Mobile-side)

**File:** `mobile/src/lib/clerk/use-session-restore.ts`

Changed the default for `profileCompleted` and `firstListingOnboardingCompleted` from `null` to `false` for authenticated users. This ensures the onboarding gate triggers for new users whose Clerk metadata hasn't been set yet.

### 3. Profile Screen Navigation (Mobile-side)

**File:** `mobile/src/app/(onboarding)/profile.tsx`

Changed the `onSuccess` handler from navigating to `/(tabs)` to navigating to `/(onboarding)/first-listing`. This ensures the user goes through the full onboarding flow (profile → listing-context → home) instead of skipping listing-context.

### 4. Onboarding Gate (Mobile-side)

**File:** `mobile/src/lib/clerk/onboarding-gate.ts`

The gate checks (already correct):
1. `profileCompleted === false` → redirect to `/(onboarding)/profile`
2. `firstListingOnboardingCompleted === false` → redirect to `/(onboarding)/first-listing`

With the `null` → `false` default change, these conditions now trigger for new users.

## Existing Onboarding Screens

### Profile Onboarding (`mobile/src/app/(onboarding)/profile.tsx`)

- Collects: `full_name`, `phone_number`, `county_id`, `locality` (optional)
- Uses: `progressiveOnboardingSchema` (Zod)
- API: `POST /api/onboarding/simplified`
- On success: navigates to `/(onboarding)/first-listing`

### Listing Context Onboarding (`mobile/src/app/(onboarding)/first-listing.tsx`)

- Collects: `activities` (multi-select from 7 options), `participation_mode` (individual/business)
- Uses: `listingContextOnboardingSchema` (Zod)
- API: `POST /api/onboarding/listing-context`
- On success: navigates to `/(tabs)/create`

## Activity Options

The mobile listing-context onboarding offers 7 activities matching the mobile schema:

| Value | Label | Description |
|-------|-------|-------------|
| `sell_produce` | Sell Produce | Crops, fruits, vegetables |
| `sell_livestock` | Sell Livestock | Cattle, goats, poultry |
| `sell_inputs` | Sell Inputs | Seeds, fertiliser, tools |
| `offer_services` | Offer Services | Training, consulting, vet |
| `sell_equipment` | Sell Equipment | Tractors, machinery |
| `buy_produce` | Buy Produce | Source from farmers |
| `other` | Other | Something else |

**Note:** The web schema (`marketplaceActivityEnum` in `unified-profile.schema.ts`) has 8 activities. The mobile schema has 7 (missing `advertise_inputs`). This is a known difference — the mobile schema's `sell_inputs` covers the web's `advertise_inputs` use case. This is not a blocker.

## Verification

- ✅ Web typecheck passes
- ✅ Mobile typecheck passes (zero errors)
- ✅ Web build passes
- ✅ Onboarding gate triggers for new users
- ✅ Profile screen navigates to listing-context
- ✅ Clerk metadata synced after each onboarding step
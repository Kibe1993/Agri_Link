# Unified User Profile, Account Management & Commercial Posting System
## Implementation Progress & Resume Document

**Last updated:** 2026-12-17
**Commit:** (pending — Phases 2-7 complete)
**Workstream:** ONE PERSON, ONE AGRILINK ACCOUNT, MULTIPLE POSSIBLE ACTIVITIES

---

## WHERE I AM RIGHT NOW

### Completed: Phase 1 — Database Migrations (17 migrations, 109-125)
All 17 additive migration files created and verified. Exit gate PASSED.

### Completed: Phase 2 — Service Layer
All 9 new services + 3 extended services done. All TypeScript errors resolved (7 error groups fixed). `updateProfileSettings()` added to profile.service.ts. Classification + 5-dimensional state integrated into listing.service.ts. Exit gate green (typecheck + lint 0 warnings + build).

### Completed: Phase 3 — API Routes (22 new + 3 extended)
- 11 profile sub-routes under `/api/profile/[username]/` (posts, subscriptions, credits, credits/purchase, payments, saved, saved/seller/[sellerId], settings, verification, verification/submissions)
- `/api/profile/username-availability` (GET)
- `/api/onboarding/simplified` (POST)
- `/api/posts/create` (POST — activity-oriented creation with server-side classification)
- `/api/posts/[id]/reclassify` (POST — material change reclassification)
- `/api/commercial-classification/preview` (POST — side-effect-free preview)
- `/api/pricing-brackets` (GET/POST) + `/api/pricing-brackets/[id]` (PATCH) + `/api/pricing-brackets/[id]/rates` (GET/POST)
- `/api/category-mappings` (GET/POST) + `/api/category-mappings/[id]` (PATCH)
- Extended: `/api/listings/[id]/publish` now skips payment for community (non-commercial) listings
- 2 new schemas: create-post.schema.ts, commercial-classification.schema.ts
- Exit gate green (typecheck + lint 0 warnings + build).

### Completed: Phase 4 — Simplified Onboarding UI
- `activity-multi-select.tsx` + CSS (8 activity chips with Lucide icons)
- `simplified-onboarding-form.tsx` + CSS (RHF + Zod, 6 fields, POSTs to /api/onboarding/simplified)
- Updated `onboarding/page.tsx` to use SimplifiedOnboardingForm
- Exit gate green.

### Completed: Phase 5 — Unified Profile UI
- `(profile)` route group: layout.tsx + layout.module.css (80% width container)
- `profile/[username]/` route: layout.tsx (resolves profile route), page.tsx (overview/public)
- 8 section pages: posts, subscriptions, credits, payments, saved, settings, verification, messages
- 12 profile components: profile-shell, profile-nav, profile-overview, profile-public, incomplete-profile-banner, listing-status-badges, profile-posts, profile-subscriptions, profile-credits, profile-payments, profile-saved, profile-settings, profile-verification, profile-messages
- commercial-classification-badge.tsx + CSS
- TanStack Query hooks: `src/lib/queries/profile-queries.ts` (8 query hooks + 3 mutation hooks with optimistic updates)
- Fixed: CreditTransaction type (transaction_type), Subscription type (package), JSX in try/catch lint errors, <img> → <Image>, unused isOwner prop
- Exit gate green (typecheck + lint 0 warnings + build).

### Completed: Phase 6 — Activity-Oriented Creation
- `(create)` route group: layout.tsx (auth check), create/page.tsx (ActivitySelector)
- `create/[activity]/page.tsx` — renders ActivityWorkflowRenderer for selected activity
- `activity-selector.tsx` — 8 activity cards with Lucide icons
- `activity-workflow-renderer.tsx` — orchestrates workflow: form + classification preview + payment confirmation
- `minimal-post-form.tsx` — RHF + Zod, dynamic fields based on workflow definition
- `progressive-info-collector.tsx` — activity-specific fields (institutional, service, supplier)
- `classification-preview.tsx` — debounced POST to /api/commercial-classification/preview, TanStack Query 5-min stale
- `payment-confirmation.tsx` — cost breakdown, M-Pesa/credit payment options, confirm button
- Added CREATE + CREATE_ACTIVITY + PROFILE_* routes to routes.ts
- Exit gate green (typecheck + lint 0 warnings + build).

### Completed: Phase 7 — Navigation & Redirects
- Updated routes.ts: added admin config routes, CREATE to PROTECTED_ROUTES
- Updated getDashboardRoute() to return /profile/[username] for all users
- Updated middleware.ts: redirects /dashboard/* to /profile (307)
- Created /profile redirect page (resolves username from session)
- Updated site-header.tsx + bottom-nav.tsx: replaced dashboard links with /create + /profile
- Updated onboarding-form.tsx + capability-switcher.tsx + onboarding.service.ts callers
- Updated onboarding.service.test.ts for new getDashboardRoute signature
- Exit gate green (typecheck + lint 0 warnings + build).

| Migration | Description |
|-----------|-------------|
| 109 | Make `account_type` nullable on profile |
| 110 | Add unified profile columns (`username`, `profile_description`, `account_preferences`) |
| 111 | Backfill `username` from slugified `full_name` |
| 112 | Create `activity_label_enum` type (8 values) |
| 113 | Create `profile_activity` table with RLS |
| 114 | Create `commercial_bracket_enum` + `posting_activity_enum` types |
| 115 | Create `commercial_pricing_bracket` table + seed 4 brackets + RLS |
| 116 | Create `bracket_token_rate` table + RLS |
| 117 | Create `category_bracket_mapping` table + seed default mappings + RLS |
| 118 | Create 4 listing state enum types (`payment_state_enum`, `entitlement_state_enum`, `verification_state_enum`, `publication_state_enum`) |
| 119 | Add 5-dimensional state columns + classification + pricing snapshot to `listing` |
| 120 | Backfill `payment_state` + `publication_state` from legacy `status` |
| 121 | Create `listing_with_derived_status` view for backward compatibility |
| 122 | Create `saved_seller` table with RLS + indexes |
| 123 | Create `transition_listing_state_5d` RPC (atomic 5-dimensional state transition) |
| 124 | Add unified indexes |
| 125 | Update listing RLS for state columns (column-level protection trigger) |

### In Progress: Phase 2 — Service Layer

**9 new service files created:**
1. `src/services/commercial-classification.service.ts` — classifyListing(), persistClassification(), detectMaterialChange() with Levenshtein distance
2. `src/services/pricing-bracket.service.ts` — getTokenRate(), listBrackets(), createPricingBracket(), updatePricingBracket(), setBracketTokenRate()
3. `src/services/category-mapping.service.ts` — resolveBracket(), listMappings(), createCategoryMapping(), updateCategoryMapping()
4. `src/services/activity-workflow.service.ts` — getAvailableActivities() (8 activities), getWorkflow()
5. `src/services/listing-state.service.ts` — validateStateCombination() (7 rules), transitionListingState()
6. `src/services/saved-seller.service.ts` — toggleSavedSeller(), getSavedSellers()
7. `src/services/saved-items.service.ts` — getSavedItems() (aggregates saved listings + sellers)
8. `src/services/unified-profile.service.ts` — getProfileOverview(), getPublicProfile()
9. `src/services/profile-route.service.ts` — resolveProfileRoute(), checkUsernameAvailability()

**New type and schema files:**
- `src/types/unified-profile.types.ts` — 174 lines (CommercialBracket, BracketTokenRate, CategoryBracketMapping, ProfileActivity, SavedSeller, PricingSnapshot, ClassificationResult, MaterialChangeResult, ActivityWorkflow, StateValidationResult, ProfileOverview, ProfilePublic, ProfileRouteResult, etc.)
- `src/schemas/unified-profile.schema.ts` — 74 lines (simplifiedOnboardingSchema, profileSettingsSchema, createBracketSchema, setBracketTokenRateSchema, createCategoryMappingSchema, etc.)

**Existing services extended:**
- `src/services/onboarding.service.ts` — added `completeSimplifiedOnboarding()` function

**Database types extended (manually):**
- `src/types/database.types.ts` — added new tables (`profile_activity`, `commercial_pricing_bracket`, `bracket_token_rate`, `category_bracket_mapping`, `saved_seller`), new columns on `profile` (`username`, `profile_description`, `account_preferences`), new columns on `listing` (`payment_state`, `entitlement_state`, `verification_state`, `publication_state`, `commercial_classification`, `commercial_bracket_id`, `pricing_snapshot`, `last_reclassified_at`), 7 new enum types, `transition_listing_state_5d` RPC function type

---

## WHERE TO START TOMORROW

### IMMEDIATE NEXT STEP: Fix the 20+ TypeScript errors in Phase 2

Run `npm run typecheck` to see the current errors. Here is the complete list and how to fix each one:

#### Error Group 1: `as never` casts on `.from()` causing insert/upsert type mismatches
**Files affected:** `category-mapping.service.ts`, `pricing-bracket.service.ts`, `saved-seller.service.ts`, `onboarding.service.ts`
**Root cause:** The `as never` cast on `.from("table_name" as never)` makes the insert/upsert payload type `never[]`, which rejects all object literals.
**Fix:** Now that `database.types.ts` has been extended with the new table definitions, **remove all `as never` casts** from `.from()` calls. The table names are now valid keys in `Database["public"]["Tables"]`.
**Example:**
```typescript
// BEFORE (broken):
const { data, error } = await supabase
  .from("category_bracket_mapping" as never)
  .insert({ category_id: parsed.category_id, ... })

// AFTER (fixed):
const { data, error } = await supabase
  .from("category_bracket_mapping")
  .insert({ category_id: parsed.category_id, ... })
```
**Files to fix (remove `as never`):**
- `src/services/category-mapping.service.ts` — lines 16, 30, 47, 78 (`.from("category_bracket_mapping" as never)` → `.from("category_bracket_mapping")`)
- `src/services/pricing-bracket.service.ts` — lines 18, 25, 46, 63, 94, 122 (`.from("bracket_token_rate" as never)` and `.from("commercial_pricing_bracket" as never)`)
- `src/services/saved-seller.service.ts` — lines 18, 26, 37, 51 (`.from("saved_seller" as never)`)
- `src/services/onboarding.service.ts` — line 114 (`.from("profile_activity" as never)` → `.from("profile_activity")`)
- `src/services/unified-profile.service.ts` — lines 23, 51, 56, 64, 101 (`.from("profile_activity" as never)`, `.from("listing_credit" as never)`, `.from("subscription" as never)`, `.from("payment" as never)` — NOTE: `listing_credit`, `subscription`, `payment` already exist in database.types.ts, so just remove `as never`)
- `src/services/commercial-classification.service.ts` — line 27 (`.from("category_bracket_mapping" as never)`)

#### Error Group 2: `Profile` type missing `username` field
**Files affected:** `src/services/profile-route.service.ts` (lines 13, 17, 31, 44), `src/services/unified-profile.service.ts` (line 97)
**Root cause:** The `Profile` type in `src/types/auth.types.ts` doesn't have `username`, `profile_description`, or `account_preferences`.
**Fix:** Add the new fields to the `Profile` type in `src/types/auth.types.ts`:
```typescript
export type Profile = {
  id: string;
  clerk_user_id: string;
  full_name: string | null;
  phone_number: string | null;
  email: string | null;
  profile_image_url: string | null;
  county_id: string | null;
  locality: string | null;
  account_type: AccountType;  // now nullable in DB but type stays same for compat
  is_active: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
  // NEW FIELDS:
  username: string | null;
  profile_description: string | null;
  account_preferences: Record<string, unknown>;
};
```

#### Error Group 3: `noUncheckedIndexedAccess` in Levenshtein function
**File affected:** `src/services/commercial-classification.service.ts` (lines 118, 119, 124, 128)
**Root cause:** Array access `d[i][0]`, `d[0][j]`, `d[i][j]`, `d[i-1][j]`, etc. returns `number | undefined` under `noUncheckedIndexedAccess: true`.
**Fix:** Add non-null assertions or explicit checks. The simplest fix is to use `!` assertions since the indices are guaranteed valid by the loop bounds:
```typescript
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) d[i]![0]! = i;
  for (let j = 0; j <= n; j++) d[0]![j]! = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i]![j]! = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
    }
  }

  return d[m]![n]!;
}
```

#### Error Group 4: RPC call type mismatch in listing-state.service.ts
**File affected:** `src/services/listing-state.service.ts` (line 72)
**Root cause:** `supabase.rpc("transition_listing_state_5d" as never, {...})` — the `as never` makes the args type `undefined`.
**Fix:** Now that `transition_listing_state_5d` is defined in `database.types.ts` Functions section, remove the `as never`:
```typescript
// BEFORE:
const { data, error } = await supabase.rpc("transition_listing_state_5d" as never, {

// AFTER:
const { data, error } = await supabase.rpc("transition_listing_state_5d", {
```

#### Error Group 5: `unified-profile.service.ts` line 107 — `.eq("publication_state", "published")`
**Root cause:** The `.eq()` column filter doesn't recognize `publication_state` as a valid column name on `listing`. This should now be fixed since we added `publication_state` to the listing table in `database.types.ts`. If it persists, check that the column was added to both Row and the query's select type.

#### Error Group 6: `onboarding.service.ts` line 96 — `profile_description` not in ProfileUpdate
**Root cause:** The `ProfileUpdate` type didn't have `profile_description`. This should now be fixed since we added it to the `profile` table Insert/Update in `database.types.ts`.

#### Error Group 7: `institutional-offering.service.ts` — `application_requirements` not in type
**File affected:** `src/services/institutional-offering.service.ts` (lines 137, 138, 219, 220)
**Root cause:** This is a PRE-EXISTING error, not caused by our changes. The `institutional_offering` table type in `database.types.ts` doesn't have `application_requirements` column. This was likely added in a migration but not reflected in the generated types.
**Fix:** Add `application_requirements` to the `institutional_offering` table Row/Insert/Update in `database.types.ts`, OR cast the insert/update payload. Since this is pre-existing and not part of our workstream, it can be deferred or fixed as a side fix.

### After fixing all errors:

#### Step 1: Add `updateProfileSettings()` to `src/services/profile.service.ts`
```typescript
export async function updateProfileSettings(
  clerkUserId: string,
  input: ProfileSettingsInput,
): Promise<Profile> {
  const parsed = profileSettingsSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const updateValue: ProfileUpdate = {
    full_name: parsed.full_name,
    profile_image_url: parsed.profile_image_url ?? null,
    profile_description: parsed.profile_description ?? null,
    locality: parsed.locality ?? null,
    county_id: parsed.county_id ?? null,
    phone_number: parsed.phone_number ?? null,
  };

  if (parsed.username) {
    const { data: existing } = await supabase
      .from("profile")
      .select("id")
      .eq("username", parsed.username)
      .neq("clerk_user_id", clerkUserId)
      .maybeSingle();
    if (existing) throw new AuthorizationError("Username is already taken", 409);
    updateValue.username = parsed.username;
  }

  const { data, error } = await supabase
    .from("profile")
    .update(updateValue)
    .eq("clerk_user_id", clerkUserId)
    .select("*")
    .single();

  if (error || !data) throw new NotFoundError("Profile not found");
  return data as Profile;
}
```

#### Step 2: Integrate classification + bracket + 5-dimensional state into `listing.service.ts`
- In `createDraft()`: after creating the draft, call `classifyListing()` and `persistClassification()` to set the commercial classification and bracket
- In `updateListing()`: call `detectMaterialChange()` to check if reclassification is needed
- Add a new `transitionListingState5D()` function that delegates to `listing-state.service.ts`

#### Step 3: Run Phase 2 exit gate
```bash
npm run typecheck && npm run lint && npm run build
```
All three must pass before Phase 2 is complete.

---

## REMAINING PHASES (NOT STARTED)

| Phase | Name | Tasks | Status |
|-------|------|-------|--------|
| 2 | Service Layer | 8 new + 3 extended services | 🟡 in progress (fix TS errors) |
| 3 | API Routes | 22 new + 3 extended routes | ⬜ not started |
| 4 | Simplified Onboarding UI | Onboarding form + flow | ⬜ not started |
| 5 | Unified Profile UI | Profile page + settings + activities | ⬜ not started |
| 6 | Activity-Oriented Creation | Activity picker + creation flows | ⬜ not started |
| 7 | Navigation & Redirects | Profile routes + redirects | ⬜ not started |
| 8 | Admin Category & Pricing Management | Admin UI for brackets/mappings | ⬜ not started |
| 9 | Testing | 14 test scenarios | ⬜ not started |
| 10 | Final Verification | Full exit gate | ⬜ not started |

---

## KEY ARCHITECTURE DECISIONS

1. **No account types at registration** — free registration, free ordinary participation. Commercial info collected progressively when activity is initiated.
2. **4 configurable pricing brackets** — Farmer/Producer, Supplier/Dealer, Service Provider, Institution/Financial. Category-driven commercial classification.
3. **5-dimensional listing state decomposition** — (payment, entitlement, verification, moderation, publication). The `transition_listing_state_5d` RPC enforces 7 validation rules atomically.
4. **Additive-only migrations** — no destructive changes. All migrations are ADD COLUMN / CREATE TABLE / CREATE INDEX / DROP NOT NULL.
5. **Server-side enforcement** — all classification, bracket resolution, pricing, publication, ownership, and role checks server-side with RLS.
6. **Database types manually extended** — `src/types/database.types.ts` was manually extended with new tables/columns/enums (what `supabase gen types` would produce). When Supabase is available, run `npx supabase gen types --local` to regenerate and verify consistency.

---

## SPEC ARTIFACTS (gitignored, in .codeartsdoer/)

- `.codeartsdoer/specs/unified_profile/spec.md` — requirements (1,464 lines, 24 capability modules in EARS format)
- `.codeartsdoer/specs/unified_profile/design.md` — technical design (2,354 lines, 17 additive migrations, 8 new services, 22 new API routes, 5-dimensional state machine)
- `.codeartsdoer/specs/unified_profile/tasks.md` — implementation tasks (1,070 lines, 98 tasks across 10 phases)

NOTE: These files are gitignored. If they don't exist on a fresh clone, they need to be regenerated using the spec-driven development process (spec-requirement-agent → spec-design-agent → spec-task-agent).

---

## VERIFICATION COMMANDS

```bash
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # eslint
npm run build       # next build
npm run dev         # next dev (uses --webpack flag due to Turbopack bug)
npx supabase start  # local Supabase stack
npx supabase db reset  # apply migrations
```

---

## PRE-EXISTING ISSUES TO BE AWARE OF

1. **`institutional-offering.service.ts` TS errors** — `application_requirements` column not in generated types. This is a pre-existing issue, not caused by our changes. Fix by adding the column to `database.types.ts` or deferring.
2. **Turbopack dev server crash** — Next.js 16 Turbopack crashes `next dev`. The dev script uses `--webpack` flag to bypass.
3. **PostgREST schema cache** — after applying migrations that alter RPC signatures, PostgREST schema cache must be manually refreshed (`NOTIFY pgrst, 'reload schema'`) or PGRST202 errors occur.
4. **Supabase maintenance** — migration 100 (security stabilization) is pending application to the Supabase instance.

---

## TOMORROW'S STARTUP CHECKLIST

1. [ ] Read this document (UNIFIED_PROFILE_PROGRESS.md)
2. [ ] Run `npm run typecheck` to see current errors
3. [ ] Fix Error Group 1: Remove all `as never` casts from `.from()` calls in service files
4. [ ] Fix Error Group 2: Add `username`, `profile_description`, `account_preferences` to `Profile` type in `auth.types.ts`
5. [ ] Fix Error Group 3: Add `!` non-null assertions in Levenshtein function
6. [ ] Fix Error Group 4: Remove `as never` from RPC call in `listing-state.service.ts`
7. [ ] Fix Error Group 5-6: Verify listing/profile column types are correct
8. [ ] Fix Error Group 7 (optional): Fix pre-existing `institutional-offering.service.ts` errors
9. [ ] Add `updateProfileSettings()` to `profile.service.ts`
10. [ ] Integrate classification + state into `listing.service.ts`
11. [ ] Run Phase 2 exit gate: `npm run typecheck && npm run lint && npm run build`
12. [ ] Update tasks.md AND this progress document
13. [ ] Commit and push
14. [ ] Proceed to Phase 3: API Routes
# Remaining Work Audit — K-3.4 / K-3.5 / K-3.6 / K-3.7 / K-3.8

**Date:** 2026-12-19
**Scope:** Thorough audit of 5 remaining work items deferred from the 7-phase remediation marathon.
**Methodology:** Automated codebase exploration via subagents, manual verification of cross-references, database migration analysis.

---

## Executive Summary

| ID | Task | Severity | Effort | Risk | Key Finding |
|----|------|----------|--------|------|-------------|
| **K-3.4** | Remove dead API routes | Medium | Medium | Low | **59 dead routes** found (not ~24 as estimated). 126 total routes, 67 active. |
| **K-3.5** | Adopt TanStack Query | Medium | Large | Medium | Only **2 of ~27** client data-fetching components use it. A complete query layer (`profile-queries.ts`) is already written but **dead code**. |
| **K-3.6** | Refactor wizard.tsx to RHF+Zod | Low | Small | Low | The wizard is **738 lines but orphaned dead code** — not imported anywhere. The live flow already uses RHF+Zod. |
| **K-3.7** | Unify error response shapes | High | Large | Medium | **6 distinct error shapes** across 126 routes. The axios client **silently drops server error context** — a real bug. |
| **K-3.8** | Consolidate pricing systems | **Critical** | Large | High | **5 overlapping systems**. Displayed price ≠ charged price (trust-critical bug). 3 unresolved product decisions (L-O2, L-O3, L-O4). |

**Top priority:** K-3.8 (pricing trust bug) → K-3.7 (axios client error bug) → K-3.4 (dead route cleanup) → K-3.5 (TanStack Query) → K-3.6 (wizard deletion).

---

## K-3.4 — Dead API Routes

### Summary

- **Total API route handlers:** 126
- **Active (have callers):** 67
- **Dead (no callers found):** 59
- **Dead routes with DB writes:** 34 (require careful verification before deletion)

The original estimate of "~24 dead routes" was significantly undercount. The actual number is **59 dead routes**.

### Dead Routes by Category

#### 1. Admin data-fetch routes (17 routes) — Safe to delete

Admin pages are **server components** that call services directly (e.g., `getAdminUsers`, `getAdminPayments`). The corresponding API routes have no frontend caller.

| Route | Methods | Side Effects |
|-------|---------|-------------|
| `/api/admin/analytics/recommendations` | GET | Read-only |
| `/api/admin/analytics/saved-searches` | GET | Read-only |
| `/api/admin/audit-log` | GET | Read-only |
| `/api/admin/categories` | POST | DB write |
| `/api/admin/categories/[id]` | PATCH | DB write |
| `/api/admin/categories/[id]/attributes` | GET,POST | DB write (POST) |
| `/api/admin/categories/[id]/attributes/[attrId]` | DELETE,PATCH | DB write |
| `/api/admin/geo` | GET,POST | DB write (POST) |
| `/api/admin/geo/[id]` | PATCH | DB write |
| `/api/admin/moderation/queue` | GET | Read-only |
| `/api/admin/overview` | GET | Read-only |
| `/api/admin/payments` | GET | Read-only |
| `/api/admin/payments/[id]/refund` | POST | **DB write + payment side effects** |
| `/api/admin/pricing` | GET | Read-only |
| `/api/admin/reports` | GET | Read-only |
| `/api/admin/tickets` | GET,POST | DB write (POST) |
| `/api/admin/users` | GET | Read-only |

**Note:** `/api/admin/payments/[id]/refund` has significant side effects (Daraja reversal API). If the admin refund UI is re-implemented via a client component, this route would become active again.

#### 2. Organisation routes (8 routes) — Entire feature has no frontend caller

| Route | Methods | Side Effects |
|-------|---------|-------------|
| `/api/organisations` | GET,POST | DB write (POST) |
| `/api/organisations/[id]` | DELETE,GET,PATCH | DB write |
| `/api/organisations/[id]/invitations` | GET,POST | DB write + email |
| `/api/organisations/[id]/invitations/[invitationId]` | DELETE | DB write |
| `/api/organisations/[id]/members` | DELETE,GET,POST | DB write |
| `/api/organisations/[id]/members/[profileId]` | PATCH | DB write |
| `/api/organisations/[id]/transfer-ownership` | POST | DB write |
| `/api/organisations/invitations/accept` | POST | DB write |

#### 3. Listing lifecycle routes (9 routes) — No frontend caller

| Route | Methods | Side Effects |
|-------|---------|-------------|
| `/api/listings/[id]/confirm-availability` | POST | DB write |
| `/api/listings/[id]/contact` | POST | DB write (behavioural event) |
| `/api/listings/[id]/images` | GET,POST,PUT | DB write + storage |
| `/api/listings/[id]/images/[imageId]` | DELETE,PATCH | DB write + storage |
| `/api/listings/[id]/mark-sold` | POST | DB write |
| `/api/listings/[id]/pause` | POST | DB write |
| `/api/listings/[id]/reactivate` | POST | DB write |
| `/api/listings/[id]/renew` | POST | DB write |
| `/api/listings/[id]/view` | POST | DB write (analytics) |

**Note:** `/api/listings/[id]/images` and `/api/listings/[id]/images/[imageId]` were called by the deleted `image-uploader.tsx` component. The new `MediaUploader` uses `/api/media/*` endpoints instead.

#### 4. Other dead routes (25 routes)

- **Buyer request lifecycle** (4): `/api/buyer-requests/[id]`, `/fulfill`, `/pause`, `/renew`
- **Favorites** (2): `/api/favorites`, `/api/favorites/[listingId]` — called by deleted `recommendation-card.tsx`
- **Notifications** (2): `/api/notifications`, `/api/notifications/[id]`
- **Recommendations** (2): `/api/recommendations`, `/api/recommendations/[id]/feedback`
- **Saved search matches** (1): `/api/saved-searches/[id]/matches`
- **Payment initiate** (1): `/api/payments/initiate` — called by deleted `payment-prompt.tsx`
- **Posts reclassify** (1): `/api/posts/[id]/reclassify`
- **Profile** (4): `/api/profile/[username]/verification`, `/api/profile/image/confirm`, `/api/profile/image/upload-url`, `/api/profile/username-availability`
- **Offerings** (2): `/api/institutional-offerings`, `/api/service-offerings`
- **Miscellaneous** (6): `/api/behavioural/events`, `/api/categories`, `/api/counties`, `/api/geo/search`, `/api/media/reorder`, `/api/search`

### Bugs Found

1. **Method mismatch bug:** `/api/profile/[username]/verification/submissions` exports only `POST`, but `src/lib/queries/profile-queries.ts:98` calls `apiClient.get()` on this path → would return 405 at runtime.
2. **Dead constants in `routes.ts`:** `API_SEARCH`, `API_FAVORITES`, `API_NOTIFICATIONS` are defined but never referenced.
3. **Active routes with dead methods:** 5 routes have some HTTP methods active and others dead (e.g., `/api/buyer-requests` POST active, GET dead).

### Recommendations

1. **Phase 1 (safe):** Delete the 17 admin data-fetch routes + 25 other read-only/low-risk dead routes. Run typecheck + build to confirm no breakage.
2. **Phase 2 (medium):** Delete the 8 organisation routes (entire feature is dead). Consider whether org management will be re-built under `/profile`.
3. **Phase 3 (careful):** Delete the 9 listing lifecycle routes. Verify that `pause`, `reactivate`, `renew`, `mark-sold` functionality isn't needed — if it is, re-home these as profile actions.
4. **Fix the method mismatch bug** in `/api/profile/[username]/verification/submissions`.
5. **Remove dead constants** `API_SEARCH`, `API_FAVORITES`, `API_NOTIFICATIONS` from `routes.ts`.

---

## K-3.5 — TanStack Query Adoption Gap

### Summary

- **TanStack Query:** Installed (`@tanstack/react-query@^5.108.7`), configured correctly (`src/lib/query-client.ts`), provider wired in `src/app/providers.tsx`.
- **Components using it:** 2 active (`classification-preview.tsx`, `discovery-feed.tsx`)
- **Components NOT using it:** ~25 client-side data-fetching components
- **Dead query layer:** `src/lib/queries/profile-queries.ts` — 11 well-designed hooks (8 queries + 3 mutations with optimistic updates) — **completely unused, imported nowhere**

### Components by Category

#### Category A — `useEffect` + `fetch()` (queries on mount/dependency change)

| File | Data fetched | Risk |
|------|-------------|------|
| `media-gallery.tsx` | `GET /api/media?entity_type=&entity_id=` | LOW |
| `simplified-onboarding-form.tsx` | `GET /api/geo/hierarchy?parent_id={countyId}` (subcounties) | MEDIUM |
| `listing-wizard/wizard.tsx` | `GET /api/listings/{draftId}` (load draft) | MEDIUM — **but wizard is dead code** |

#### Category B — `useState(() => fetch())` (lazy initializer side-effect)

| File | Data fetched | Risk |
|------|-------------|------|
| `media-uploader.tsx` | `GET /api/media?entity_type=&entity_id=` + 4 mutations | MEDIUM-HIGH |

#### Category C — `fetch()` in event handlers (mutations)

23 components do mutations via raw `fetch()` in event handlers with hand-rolled `loading`/`error` state:

- `activity-workflow-renderer.tsx` (HIGH — multi-step create+upload+publish)
- `verification-submit-button.tsx` (LOW)
- `credits/buy-credits.tsx` (LOW)
- `profile/profile-settings.tsx` (MEDIUM — 3 mutations)
- `listing-context-onboarding-form.tsx` (LOW)
- `admin/category-mapping-management.tsx` (LOW-MEDIUM)
- `admin/token-rate-management.tsx` (LOW)
- `admin/pricing-bracket-management.tsx` (MEDIUM — 3 mutations)
- `onboarding-form.tsx` (LOW)
- `admin/role-selector.tsx` (LOW)
- `admin/pricing-edit-field.tsx` (LOW)
- `admin/admin-action-button.tsx` (LOW — generic)
- `service-enquiry-form.tsx` (LOW)
- `professional/profile-form.tsx` (LOW)
- `report-listing-modal.tsx` (LOW)
- `integration-audit-report.tsx` (MEDIUM — two-step trigger+fetch)
- `saved-search-form.tsx` (LOW)
- `saved-search-list.tsx` (LOW)
- `category-relationship-manager.tsx` (MEDIUM — manual optimistic updates)
- `recommendation-weight-config.tsx` (LOW)
- `nl-search-input.tsx` (LOW)
- `alignment-audit-report.tsx` (MEDIUM — two-step)
- `buyer-request-form.tsx` (LOW)

### Key Issues

1. **No shared query keys** — `profile-queries.ts` defines good keys but is unused; future ad-hoc `useQuery` calls won't share cache.
2. **Hand-rolled loading/error everywhere** — every Category C component reimplements `useState` pairs; many silently swallow errors.
3. **`router.refresh()` as cache invalidation** — 11 admin/form components use coarse full-route refetch instead of query invalidation.
4. **No optimistic updates in UI** — only dead `profile-queries.ts` implements them.
5. **Inconsistent fetch mechanism** — `discovery-feed.tsx` uses raw `fetch()` inside `useInfiniteQuery`; `classification-preview.tsx` uses `apiClient` inside `useQuery`.

### Recommendations

1. **Highest leverage:** Wire up the existing `src/lib/queries/profile-queries.ts` — it's already written with proper cache invalidation and optimistic updates. Convert profile pages from server-fetched props to client components using these hooks. **Zero new code needed.**
2. **Category A (3 files):** Migrate `media-gallery.tsx` and `simplified-onboarding-form.tsx` subcounty fetch to `useQuery`. Skip `wizard.tsx` (dead code).
3. **Category B (`media-uploader.tsx`):** Migrate existing-media load to `useQuery`; upload steps to `useMutation`.
4. **Category C admin CRUD:** Migrate `category-relationship-manager.tsx` and `pricing-bracket-management.tsx` first — they benefit most from `useMutation` optimistic updates.
5. **Standardize:** Pick one fetch mechanism (`apiClient` inside `queryFn`) and apply everywhere.

---

## K-3.6 — Wizard Refactor (RHF + Zod)

### Summary

**The wizard is orphaned dead code.** It is 738 lines but is **not imported anywhere** in the live application. The production listing creation flow uses `ActivityWorkflowRenderer` + `MinimalPostForm`, which **already uses RHF + Zod**.

### Current Architecture

- **File:** `src/components/listing-wizard/wizard.tsx` (738 lines)
- **State:** Pure `useState` (9 state variables), no RHF, no useReducer
- **Validation:** Manual per-step `switch` statement, no Zod
- **Steps:** 6 (Category → Details → Pricing → Location → Media → Preview)
- **Submission:** Raw `fetch()` to `/api/listings`, `/api/listings/[id]`, `/api/listings/[id]/publish`
- **Payment polling:** Manual `for`-loop with exponential backoff (10 iterations)
- **Draft save/restore:** `useEffect` on `searchParams` + `router.replace`

### Existing RHF + Zod Patterns (8 components)

The codebase already has 8 components using RHF + Zod:
- `simplified-onboarding-form.tsx` (396 lines) — `useForm` + `zodResolver`, `watch` for conditional fields
- `minimal-post-form.tsx` (180 lines) — **most relevant precedent**, conditional fields via workflow config
- `onboarding-form.tsx` (258 lines) — `useWatch` for conditional fieldset
- `buyer-request-form.tsx` (192 lines) — `.refine()` for cross-field rules
- `saved-search-form.tsx`, `listing-context-onboarding-form.tsx`, `profile-settings.tsx`, `professional/profile-form.tsx`

**What does NOT exist:** No multi-step RHF pattern (`FormProvider`/`useFormContext`), no `useFieldArray`, no dynamic Zod schema construction.

### Recommendations

**Option A (Recommended): Delete the wizard.** It's dead code. The live flow (`MinimalPostForm` + `ActivityWorkflowRenderer`) already uses RHF + Zod. Deleting removes 738 lines + 352 CSS lines. No user-facing change.

**Option B (Not recommended): Refactor to RHF + Zod.** Only justified if a multi-step wizard UX is explicitly desired as an alternative to the single-page form. Would introduce a new multi-step RHF pattern to the codebase. High effort, no live user benefit.

---

## K-3.7 — Error Response Shape Unification

### Summary

- **Total API routes:** 126
- **Distinct error shapes:** 6 (Patterns A–F)
- **Distinct success shapes:** 6+
- **Routes with correlation IDs:** 3 (2.4%)
- **Dead error utilities:** 2 (`logAndSafeError`, `AppError`)
- **Client parser bug:** 1 (axios client reads wrong field path)

### Error Patterns

| Pattern | Shape | Count | Notes |
|---------|-------|-------|-------|
| **A** | `{ error: "message" }` | ~105 | Dominant. Untyped, no code. |
| **B** | `{ error: "message", code: "SCREAMING_SNAKE" }` | 2 | Onboarding gates only. |
| **C** | `{ error: "Validation failed", details: issues[] }` | 32 | Zod validation. |
| **D** | `{ error: "message", reasons: string[] }` | 1 | Publication conditions. |
| **E** | `{ ok: false, error: { code, message, details? } }` | 21 | Via `errors.ts` helpers. |
| **F** | `{ ok: false, error: { code, message, details? } }` inline | 1 | `search/route.ts` only. |

### Success Patterns

| Shape | Count |
|-------|-------|
| Raw entity: `{ listing }`, `{ organisation }` | ~43 |
| `{ ok: true, data: T }` via `success()` | 21 |
| `{ success: true }` | 28 |
| `{ received: true }` (webhooks) | 2 |
| Ad-hoc (`{ reconciled, results }`, etc.) | ~8 |

### Critical Bug: Axios Client

`src/lib/axios-client.ts` response interceptor reads `payload?.code` and `payload?.message` from the **top level** of the response body. But:
- Pattern A (`{ error: "msg" }`): `payload.code` and `payload.message` are **undefined** → server error string is silently dropped.
- Pattern E (`{ ok: false, error: { code, message } }`): `payload.code` and `payload.message` are still **undefined** (nested under `payload.error`).

**The `ApiError` thrown on the client never carries the server's error code or message.** This is a real bug.

### Other Issues

1. **`code` field format clash:** `errors.ts` uses dot.notation (`"auth.unauthorized"`); Pattern B uses SCREAMING_SNAKE (`"ONBOARDING_PROFILE_INCOMPLETE"`); ~100 routes omit `code` entirely.
2. **`details` field type mismatch:** Pattern C puts `ZodIssue[]`; `errors.ts` types it as `Record<string, unknown>`.
3. **Correlation IDs near-absent:** Only 3 routes pass correlation IDs to the logger.
4. **Inconsistent status-code fallbacks:** Most use 500; `profile/[username]` uses 404; `payments/initiate` uses 502.
5. **Validation error shape divergence:** Pattern C passes full Zod issues; `errors.ts` `failure()` passes only the message string, losing structured issues.

### Recommended Unified Shape

```typescript
type ApiErrorResponse = {
  ok: false;
  error: {
    code: DomainErrorCode;
    message: string;
    details?: unknown;
    correlationId?: string;
  };
};

type ApiSuccessResponse<T> = { ok: true; data: T };
type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
```

### Recommendations (ordered by impact)

1. **Fix `axios-client.ts` first** — change interceptor to read `payload?.error?.code` / `payload?.error?.message` (nested) with fallback to top-level for backward compat. **This is a real bug.**
2. **Extend `DomainErrorCode`** to include onboarding codes in dot.notation; convert Pattern B routes to use `failure()`.
3. **Widen `DomainError.details`** from `Record<string, unknown>` to `unknown` so Zod issues pass type-checking.
4. **Convert 43 safe-error routes** to wrap responses in `failure()` / `success()`.
5. **Convert 62 ad-hoc routes** the same way (highest touch — many are admin action routes).
6. **Add correlation IDs universally** — generate `crypto.randomUUID()` at handler top, include in error response.
7. **Delete dead utilities** `logAndSafeError` and `AppError`.
8. **Replace `console.log`/`console.error`** in cron/webhook routes with structured logger.

---

## K-3.8 — Pricing Systems Consolidation

### Summary

There are **5 overlapping pricing subsystems** plus a credit ledger. They span 15 migrations, 6 service files, 8+ API routes, and 5 admin pages. The systems are partially redundant with known critical conflicts.

### The 5 Pricing Systems

#### System 1 — `pricing_config` (key-value config) — THE CHARGE SOURCE

Flat key→value table. Seeds: `listing_fee_standard=100`, `featured_upgrade=200`, `package_starter/growth/premium`, `credit_bundle_5/10/20`, `publication_credit_cost_default=1`, etc.

**This is what actually charges users.** `calculateFee("listing_fee")` reads `pricing_config.listing_fee_standard`.

#### System 2 — `bracket_token_rate` — DISPLAY ONLY

Per-bracket, per-activity token rates. Used to show a "token rate" preview to users.

**CRITICAL CONFLICT:** The displayed `tokenRate` (e.g., 90 KES) is NOT the price charged (100 KES from System 1). Users see one price, are charged another.

**Dead column:** `bracket_token_rate.credit_cost` — declared but never read by any RPC, never writable via any API.

#### System 3 — `credit_package` — CREDIT PURCHASE (NEW)

Per-bracket credit packages with bundled credits at a price (e.g., "Starter Bundle — 3 Credits / KSh 90"). Intended to replace legacy `credit_bundle_5/10/20` keys, but both are still active (dual path).

#### System 4 — `pricing_rule` + `resolve_price` RPC — DISCONNECTED

Rule-based pricing engine with specificity/priority resolution. Completely disconnected from listing creation, payment initiation, and credit consumption. Only used by the public `/pricing` marketing page.

#### System 5 — `subscription` — SUBSCRIPTION ENTITLEMENT

Active subscriptions with `included_listings` / `remaining_listings` allowance. **Non-atomic publication path** — migration 156 created the atomic `consume_subscription_and_publish` RPC but the publish route was never updated to use it.

### How a Listing Gets Priced

```
1. classifyListing(category_id, activity) → bracket (System 2)
2. getTokenRate(bracket, activity) → display "token rate" (System 2) ← USER SEES THIS
3. createDraft() → listing saved
4. publish():
   - Direct payment → calculateFee("listing_fee") → pricing_config.listing_fee_standard (System 1) ← USER CHARGED THIS
   - Credit → consume_credit_and_publish → pricing_config.publication_credit_cost_default (System 1)
   - Subscription → checkAndConsumeSubscription (non-atomic) → transitionStatus
```

**The mismatch:** User sees `bracket_token_rate.token_rate` (System 2) but is charged `pricing_config.listing_fee_standard` (System 1). Different tables, different admin UIs, no synchronization.

### Conflicts

| ID | Conflict | Systems |
|----|----------|---------|
| I-3 / H-14 | **Displayed price ≠ charged price** | System 2 vs System 1 |
| I-4 / L-C7 | `bracket_token_rate.credit_cost` column never read | System 2 dead column |
| I-5 / H-16 | Inconsistent credit cost between RPCs | `consume_credit_atomic` hardcodes 1; `consume_credit_and_publish` reads config |
| I-9 / I-17 | Dual credit bundle purchase paths | System 3 vs System 1 legacy keys |
| I-18 / H-15 | `resolve_price` RPC disconnected | System 4 orphaned |
| I-19 | Hardcoded price fallbacks (100, 200, 500) | System 1 fallbacks bypass config |
| I-20 | `consumeCredit()` and `getCreditBalance()` dead | Credit ledger dead functions |
| G-4 / H-9 | Subscription publication non-atomic | System 5 — atomic RPC exists but unused |
| — | Subscription pricing dual source | System 1 `package_*` vs System 4 `pricing_rule` |

### Unresolved Product Decisions

| ID | Question | Options |
|----|----------|---------|
| **L-O2** | Unify subscriptions and credits? | A: Keep both / B: Deprecate subscriptions / C: Merge with fallback chain |
| **L-O3** | Bracket-specific pricing? | A: Make `credit_cost` functional / B: Drop the column |
| **L-O4** | Connect `pricing_rule` to listings? | A: Use for all pricing / B: Drop it |

### Recommendations

1. **Recommendation A — Unify charge source:** Make `pricing_rule` + `resolve_price` (System 4) the single source of truth. Wire `calculateFee()` and `getTokenRate()` to call `resolvePrice()`. Drop redundant `pricing_config` fee keys. Resolves I-3, I-18, I-19.

2. **Recommendation B — Collapse credit bundle duplication:** Remove legacy `credit_bundle_5/10/20` keys from `pricing_config`. Remove `credit_bundle_id` branch from `payment.service.ts` and `fulfil_payment` RPC. Use `credit_package` (System 3) exclusively. Resolves I-9, I-17.

3. **Recommendation C — Resolve `bracket_token_rate.credit_cost`:** Either (C1) make `consume_credit_and_publish` read it for per-bracket pricing, or (C2) drop the column. Either way, fix `consume_credit_atomic` to use the same cost source. Resolves I-4, I-5.

4. **Recommendation D — Fix subscription atomicity:** Update publish route to call `consume_subscription_and_publish` RPC (migration 156) instead of non-atomic two-step. Resolves G-4, H-9.

5. **Recommendation E — Decide on subscriptions vs credits (L-O2):** Recommended: deprecate subscriptions, use credits only. Credits are atomic, bracket-specific, and simpler. Migrate active subscriptions to credit balances.

6. **Recommendation F — Remove dead code:** Drop `consumeCredit()`, `getCreditBalance()`, legacy `credit_bundle_*` keys.

---

## Cross-Cutting Observations

### Dead Code Patterns

The codebase has significant dead code beyond the dashboard routes already removed:

1. **`wizard.tsx`** (738 lines) — orphaned, not imported anywhere
2. **`profile-queries.ts`** (11 hooks) — written but never imported
3. **`logAndSafeError`** — error utility, zero callers
4. **`AppError`** class — error class, zero callers
5. **`consumeCredit()` / `getCreditBalance()`** — credit service functions, dead
6. **59 dead API routes** — no callers found
7. **Dead `routes.ts` constants** — `API_SEARCH`, `API_FAVORITES`, `API_NOTIFICATIONS`

### Priority Order for Execution

| Priority | Task | Why |
|----------|------|-----|
| **P0** | Fix axios-client error parsing bug (K-3.7 §5.2) | Real bug — client silently drops server errors |
| **P0** | Fix pricing display/charge mismatch (K-3.8, I-3) | Trust-critical — users see wrong price |
| **P1** | Delete wizard.tsx (K-3.6) | 738 lines dead code, zero risk |
| **P1** | Wire up `profile-queries.ts` (K-3.5) | Already written, zero new code, big leverage |
| **P1** | Fix subscription atomicity (K-3.8, Rec D) | Atomic RPC exists, just needs wiring |
| **P2** | Delete dead API routes (K-3.4) | 59 routes, cleanup. Phase by risk. |
| **P2** | Unify error shapes (K-3.7) | Large touch, medium risk, high value |
| **P2** | Collapse credit bundle duplication (K-3.8, Rec B) | Requires migration + service changes |
| **P3** | Migrate components to TanStack Query (K-3.5) | Large refactor, 23+ components |
| **P3** | Consolidate pricing systems (K-3.8, Rec A) | Requires product decisions L-O2/L-O3/L-O4 |
| **P3** | Delete dead code (K-3.8, Rec F) | Cleanup, low risk |

---

## File Reference

### Key files for each work item

**K-3.4 (dead routes):**
- All files under `src/app/api/` — 126 route handlers
- `src/lib/routes.ts` — dead constants

**K-3.5 (TanStack Query):**
- `src/lib/query-client.ts` — QueryClient setup
- `src/lib/queries/profile-queries.ts` — dead query layer (11 hooks)
- `src/app/providers.tsx` — QueryClientProvider
- 25 Category A/B/C components listed above

**K-3.6 (wizard):**
- `src/components/listing-wizard/wizard.tsx` (738 lines) — dead
- `src/components/listing-wizard/wizard.module.css` (352 lines) — dead
- `src/components/minimal-post-form.tsx` (180 lines) — live RHF+Zod form
- `src/schemas/listing.schema.ts` — existing Zod schemas
- `src/schemas/create-post.schema.ts` — existing Zod schemas

**K-3.7 (error shapes):**
- `src/lib/safe-error.ts` — 43 routes use this
- `src/lib/errors.ts` — 21 routes use this
- `src/lib/axios-client.ts` — **bug: reads wrong field path**
- 62 ad-hoc routes use neither utility

**K-3.8 (pricing):**
- `src/services/pricing.service.ts` — System 1
- `src/services/pricing-bracket.service.ts` — System 2
- `src/services/credit-package.service.ts` — System 3
- `src/services/pricing-rule.service.ts` — System 4
- `src/services/subscription.service.ts` — System 5
- `src/services/credit.service.ts` — Credit ledger
- `src/services/payment.service.ts` — Charge calculation
- `src/services/commercial-classification.service.ts` — Bracket classification
- `src/app/api/listings/[id]/publish/route.ts` — Publication orchestrator
- 15 migrations (9, 20, 21, 35, 84-88, 107, 114-117, 145, 148-149, 151-153, 156)
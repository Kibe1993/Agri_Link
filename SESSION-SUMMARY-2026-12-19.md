# Session Summary — 2026-12-19

## What We Did Today

### 1. Cloudinary Media Upload Fixes (commits e36ba89, 09592d4 + uncommitted)

**Problem:** Image/video thumbnails on the post-create success screen returned Cloudinary 404s. Multiple root causes were identified and fixed:

| Fix | Files | Details |
|-----|-------|---------|
| CSP blocking Cloudinary | `next.config.ts` | Added `https://api.cloudinary.com https://res.cloudinary.com` to `connect-src` |
| Wrong signature algorithm | `cloudinary.adapter.ts` | Replaced manual `createHmac("sha1")` with `cloudinary.utils.api_sign_request()` |
| Confirm 502 via manual fetch | `cloudinary.adapter.ts` | Replaced `fetch()` with `cloudinary.api.resource()` SDK method |
| Resource type from path prefix | `cloudinary.adapter.ts` | Added `resourceTypeFromPath()` helper — infers from file extension, not `storagePath` prefix |
| Non-Error SDK throws | `cloudinary.adapter.ts` | Added `extractErrorMessage()` / `extractErrorStatus()` helpers |
| Browser MIME fallback | `listing-media-upload.ts` | Added `inferMimeType()` for `application/octet-stream` fallback |
| MIME verification flow | `media.service.ts`, `media-mime.service.ts`, migration 168 | Persist declared MIME in `pending_media_upload`, retrieve during confirmation, pass `ConfirmResult` to `verifyMimeType` |
| **public_id included extension (root cause of 404)** | `cloudinary.adapter.ts` | Cloudinary stored assets with extension in public_id, but CDN URL strips extension → 404. Fixed: `publicId = uuid` (no extension), `storagePath` keeps extension for internal use. Added `stripExtension()` for Admin API calls (`confirmUpload`, `deleteAsset`) |
| MediaUploader missing signing params | `media-uploader.tsx` | `uploadFile` only sent `file` in FormData — fixed to send `folder`, `public_id`, `api_key`, `timestamp`, `signature` |
| Double `/api/api/` prefix | `delete-listing-confirmation.tsx`, `listing-edit-form.tsx` | `apiClient` already has `baseURL: ${baseURL}/api` — removed extra `/api/` prefix |
| Media not displaying for logged-out buyers | `media.service.ts`, `media/route.ts` | Added `getEntityMediaPublic()` using public Supabase client, fallback in GET route |

### 2. Bracket-Based Pricing Fixes (commits e36ba89, 09592d4)

**Problem:** Publish route used `calculateFee("listing_fee")` (100 KES fallback from `pricing_config`), not `bracket_token_rate`. Daraja was called during auto-publish for listings the create route said were free.

| Fix | Files | Details |
|-----|-------|---------|
| `getListingFee()` helper | `pricing-bracket.service.ts` | Reads `bracket_token_rate` by `commercial_bracket_id` AND `posting_activity`, falls back to `calculateFee("listing_fee")` |
| Publish route uses bracket fee | `publish/route.ts` | Wired `getListingFee()` into publish and `initiatePayment` |
| `bracket_token_rate` seeded | migration 169 | Seeded correct rates: farmer 90 KES, supplier inputs 40, equipment 150, service 150 |
| `posting_activity` column | migration 170 | Added to listing table for deterministic per-activity pricing |
| `authorise_publication` RPC fixed | migration 171 | Filters by `posting_activity`, allows zero-fee commercial listings |
| Activity persisted at creation | `commercial-classification.service.ts`, `posts/create/route.ts`, `reclassify/route.ts` | `persistClassification` stores `posting_activity` |
| axios error parsing | `axios-client.ts` | Fixed to read nested `{ ok: false, error: { code, message } }` shape |

### 3. Publication Status Enum Fix (migrations 166-167)

- Migration 166: Added `refunded` to `payment_status_enum` (trigger referenced it but enum didn't include it)
- Migration 167: Fixed payment status transition trigger type casting

### 4. Deleted Listing Filter

- `profile/[username]/posts/page.tsx`: Added `.is("deleted_at", null)` filter
- `listing-owner-actions.tsx`, `profile-posts.tsx`: Added `refreshAfterDelete` prop

### 5. Explicit Publish Button on Success Screen (uncommitted)

**Problem:** Listings were auto-published after creation. User wanted explicit control — a "Publish" button that checks for credits or initiates payment.

**Changes in `activity-workflow-renderer.tsx`:**
- Removed auto-publish logic
- Stores `paymentRequired` and `creditsAvailable` from create API response
- Added `handlePublish()` function:
  - Free/community listings → publish immediately
  - Paid listings with credits → `useCredit: true` → publish immediately
  - Paid listings without credits → initiate M-Pesa STK push → show "Check your phone" message
- Success screen now shows three states:
  - **Ready to publish** → MediaUploader + "Publish Listing" button + "Save as Draft" button
  - **Published** → "Your listing is now live" + "View Listing" button + "Finish"
  - **Payment pending** → M-Pesa prompt message + "Finish"

### Migrations Applied to Production (166-171)

All six migrations were pushed to production via `npx supabase db push --remote --yes`.

### Commits Made Today

| Commit | Description |
|--------|-------------|
| `e36ba89` | Cloudinary upload, MIME verification, bracket-based pricing, deleted-listing filter (28 files) |
| `09592d4` | Phase 1 Pricing Truth: activity-filtered bracket rates, zero-fee commercial, axios error parsing (9 files) |
| *(uncommitted)* | Cloudinary public_id extension fix, MediaUploader signing params, explicit Publish button |

---

## What Is Left

### Immediate (uncommitted work to commit)
- Cloudinary `public_id` extension fix (`cloudinary.adapter.ts`)
- MediaUploader signing parameters fix (`media-uploader.tsx`)
- Explicit Publish button on success screen (`activity-workflow-renderer.tsx`, `.module.css`)

### Known Limitations
- **Existing Cloudinary assets still 404** — Assets uploaded before the fix are stored with the extension in the public_id. New uploads work correctly. Existing `entity_media` records would need their Cloudinary assets renamed via Admin API or re-uploaded.
- **No DARAJA_ env vars in `.env`** — Daraja credentials are not set. M-Pesa payment initiation will fail until `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET`, `DARAJA_SHORTCODE`, `DARAJA_PASSKEY`, and `DARAJA_CALLBACK_URL` are configured.

### Phase 2: Architectural Cleanup (not started)
Reference: `REMAINING-WORK-AUDIT.md`

| Task | Effort | Details |
|------|--------|---------|
| Delete `wizard.tsx` | Small | 738 lines of orphaned dead code, not imported anywhere |
| Delete 59 dead API routes | Medium | 34 have DB writes — need careful verification |
| Unify error response shapes | Large | 6 distinct error shapes across 126 routes |
| Collapse credit bundle duplication | Medium | Multiple overlapping pricing systems |

### Phase 3: TanStack Query Adoption (not started)
Reference: `REMAINING-WORK-AUDIT.md`

- Only 2 of ~27 client data-fetching components use TanStack Query
- A complete query layer (`profile-queries.ts`) is already written but is dead code
- Effort: Large; Risk: Medium

---

## Where We Start Tomorrow

1. **Commit and push** the uncommitted work (Cloudinary fix, MediaUploader fix, Publish button)
2. **Verify the Publish button works end-to-end** — test with a real listing creation:
   - Free/community listing → should publish immediately
   - Paid listing with credits → should consume a credit and publish
   - Paid listing without credits → should initiate M-Pesa (once Daraja env vars are set)
3. **Consider renaming existing Cloudinary assets** — write a one-time script using `cloudinary.api.rename()` to strip extensions from existing public_ids, fixing thumbnails for already-uploaded media
4. **Begin Phase 2: Architectural Cleanup** — start with the safest deletions:
   - Delete `wizard.tsx` (orphaned, not imported)
   - Delete dead admin data-fetch routes (17 routes, server components call services directly)
   - Unify error response shapes across API routes
5. **Then Phase 3: TanStack Query** — wire up the existing `profile-queries.ts` dead code layer into client components
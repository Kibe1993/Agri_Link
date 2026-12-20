# Agrilink Kenya — Security Remediation Report

**Date:** 2026-12-15  
**Scope:** Critical and high-priority security stabilization of existing Agrilink application  
**Approach:** Inspect-first, fix-only-identified-issues, no redesign  

---

## Executive Summary

Nine security phases were completed. Five code-level vulnerabilities were fixed, three database migrations were created and two applied (one pending due to Supabase maintenance), and one credential exposure was remediated. All changes pass typecheck, lint, build, and the existing test suite (278 passed, 0 errors).

---

## Phase 1: Environment Files & Secret Hygiene — COMPLETE

### Issue Found
- `.env.example` contained a **real Supabase `service_role` key** (JWT with `"role":"service_role"` for project `buvakuusfmjnnqhpxhqb`). The file was tracked in git, exposing the credential in commit history.

### Actions Taken
- Removed `.env.example` from git tracking (`git rm .env.example`).
- Updated `.gitignore` to exclude all `.env*` patterns (`.env.example`, `.env.development`, `.env.production`, `.env.test`).
- Created `ENVIRONMENT_VARIABLES.md` with safe documentation of all required env vars (no real credentials).

### External Action Required
- **Rotate the Supabase `service_role` key** in the Supabase dashboard. The key is in git history and must be considered compromised.

---

## Phase 2: Storage Authorization & Upload Security — COMPLETE

### Issue Found
- `confirmUpload()` in `src/services/storage.service.ts` deleted the `pending_upload` record **before** verifying the uploaded file exists. If the file was missing, the user could never retry confirmation.

### Action Taken
- Reordered `confirmUpload()`: verify file exists first, then delete `pending_upload` record. Users can now retry if the upload didn't complete.

### Verified Secure
- Upload path ownership verified via `getListingById(session, listingId)` before issuing signed URLs.
- `pending_upload` table has proper RLS (`profile_id = current_profile_id()`).
- `deleteImage` and `setPrimaryImage` verify listing ownership via `seller_profile_id` match.
- Bucket-level MIME type and file size limits enforced by Supabase Storage.
- No path traversal possible (server generates paths with `crypto.randomUUID()`).
- Storage RLS policies use `auth.uid()` but paths use `listingId` — policies are overly restrictive (not permissive), so security is not weakened. Actual security comes from service-layer ownership checks.

---

## Phase 3: Payment Ownership & Integrity — COMPLETE

### Critical Issue Found
- `initiatePayment()` in `src/services/payment.service.ts` did **not verify listing ownership** before creating payments for `listing_fee`, `featured_upgrade`, or `renewal`. Any user could initiate a payment for another user's listing, and the `fulfil_payment` RPC would transition that listing's status.

### Action Taken
- Added `await getListingById(session, listingId)` calls for all three listing-related payment types. This verifies `seller_profile_id === session.profile.id` via the authenticated client with RLS.

### Issue Found
- `fulfil_payment`, `transition_listing_status`, and `consume_credit_atomic` RPCs were `security definer` without REVOKE — any authenticated user could call them via PostgREST to bypass payment, modify any listing's status, or consume others' credits.

### Action Taken
- Created and applied migration `00000000000098_revoke_sensitive_rpc_access.sql`: revoked execute on these RPCs (plus `cleanup_expired_pending_uploads`) from `public`, `anon`, and `authenticated`.
- Verified all server-side callers use `getSupabaseServiceRole()`.

### Verified Secure
- Payment callback verified via `queryStkPush` (Daraja STK query API) before fulfillment.
- `fulfil_payment` RPC is idempotent and checks payment status.
- Payment amount set server-side, not from callback.
- Callback deduplication via `callback_event` payload hash.

---

## Phase 4: Safaricom Daraja Callback Security — COMPLETE

### Issues Found
1. IP allowlist was optional even in production — fail-open behavior.
2. `processCallback()` silently swallowed parse errors (no logging).

### Actions Taken
1. Made IP allowlist required when `DARAJA_ENVIRONMENT === "production"`. If not set, callbacks are rejected with 403.
2. Added `console.error` logging for callback parse failures.

### Verified Secure
- Callback verified via `queryStkPush` before fulfillment — primary security control.
- Daraja credentials are server-only (never exposed to browser).
- Callback schema validates payload structure with Zod.

---

## Phase 5: Onboarding Transactional Integrity — COMPLETE

### Issue Found
- `completeOnboarding()` in `src/services/profile.service.ts` set `onboarding_completed: true` in the **first step**, before saving capabilities and business profile. If a subsequent step failed, the profile was marked onboarded with incomplete data.

### Action Taken
- Split the profile update into two steps:
  1. Update profile fields (name, phone, email, county, etc.) — without `onboarding_completed`.
  2. After capabilities and business profile are saved, set `onboarding_completed: true` as the final step.
- If any step fails, `onboarding_completed` remains `false`, and the user can retry.

### Verified Secure
- Onboarding uses authenticated client with RLS — user can only modify their own profile.
- Input validated with Zod schema before any writes.

---

## Phase 6: Rate Limiting — COMPLETE

### Issue Found
- `checkRateLimit()` in `src/lib/rate-limit.ts` silently swallowed errors (fail-open with no logging).
- `check_rate_limit`, `promote_primary`, and `promote_next_primary` RPCs were `security definer` without REVOKE — any authenticated user could call them via PostgREST.

### Actions Taken
1. Added `console.error` logging for rate limit check failures. Fail-open behavior retained for availability (database error shouldn't block all users), but errors are now visible.
2. Created and applied migration `00000000000099_revoke_additional_rpc_access.sql`: revoked execute on these RPCs from `public`, `anon`, and `authenticated`.

### Note
- Rate limiting infrastructure exists but is not currently wired up to any endpoint. The `RATE_LIMITS` constants and `checkRateLimit` function are available for future use.

---

## Phase 7: Migration Safety — COMPLETE

### Issues Found
1. `audit_log` RLS policy was `to authenticated using (true)` — any authenticated user could read all audit logs via PostgREST.
2. `integration_audit_result` RLS policy was `using (true)` — any role (including `anon`) could read all integration audit results.

### Action Taken
- Created migration `00000000000100_fix_audit_rls_policies.sql`: changed both policies to `using (is_admin())` — admin-only read.
- **Migration 100 NOT YET APPLIED** — Supabase is under scheduled maintenance until 2026-12-15 15:00:00 GMT. Must be applied after maintenance window.

### Verified Secure
- All 50 tables have RLS enabled — no gaps.
- No destructive `drop table`, `drop column`, or `drop constraint` statements in any migration.
- No explicit `grant` on functions (existing grants revoked in migrations 98 and 99).
- All other `using (true)` policies are appropriate (public reference data or `service_role`-only).

---

## Phase 8: Regression Testing — COMPLETE

### Results
- **Typecheck:** 0 errors
- **Lint:** 0 errors, 85 warnings (all pre-existing)
- **Build:** succeeds
- **Tests:** 278 passed, 593 skipped, 0 errors (matches baseline)
- **No regressions** introduced by security fixes.

---

## Phase 9: Final Verification — COMPLETE

### Verification Results
- `npm run typecheck`: PASS (0 errors)
- `npm run lint`: PASS (0 errors, 85 pre-existing warnings)
- `npm run build`: PASS
- `npx vitest run`: PASS (278 passed, 593 skipped, 0 errors)

---

## Changed Files Inventory

### Source Code Changes
1. `src/services/storage.service.ts` — Fixed `confirmUpload` order of operations (verify before delete).
2. `src/services/payment.service.ts` — Added listing ownership checks for all listing-related payments; added error logging for callback parse failures.
3. `src/app/api/payments/callback/route.ts` — Made IP allowlist required in production.
4. `src/services/profile.service.ts` — Fixed onboarding transactional integrity (set `onboarding_completed` last).
5. `src/lib/rate-limit.ts` — Added error logging for rate limit check failures.

### Configuration Changes
6. `.gitignore` — Added exclusions for `.env.example`, `.env.development`, `.env.production`, `.env.test`.
7. `.env.example` — Removed from git tracking (contained real service_role key).

### New Files
8. `ENVIRONMENT_VARIABLES.md` — Safe documentation of environment variables.
9. `supabase/migrations/00000000000098_revoke_sensitive_rpc_access.sql` — Revoke execute on security-sensitive RPCs.
10. `supabase/migrations/00000000000099_revoke_additional_rpc_access.sql` — Revoke execute on additional RPCs.
11. `supabase/migrations/00000000000100_fix_audit_rls_policies.sql` — Fix overly permissive audit log RLS policies.

---

## Database Migration Report

| Migration | Description | Status |
|-----------|-------------|--------|
| 098 | Revoke execute on `fulfil_payment`, `transition_listing_status`, `consume_credit_atomic`, `cleanup_expired_pending_uploads` | **APPLIED** |
| 099 | Revoke execute on `check_rate_limit`, `promote_primary`, `promote_next_primary` | **APPLIED** |
| 100 | Fix `audit_log` and `integration_audit_result` RLS policies to use `is_admin()` | **PENDING** (Supabase maintenance until 15:00 GMT) |

---

## External Actions Still Required

1. **Rotate the Supabase `service_role` key** in the Supabase dashboard. The key was exposed in git history via `.env.example` and must be considered compromised.
2. **Apply migration 100** (`00000000000100_fix_audit_rls_policies.sql`) after the Supabase maintenance window ends (estimated 2026-12-15 15:00:00 GMT). Run: `npx supabase db push --remote --include-all --yes`
3. **Set `DARAJA_CALLBACK_IP_ALLOWLIST`** in production environment variables. The callback endpoint now requires this in production (`DARAJA_ENVIRONMENT=production`). Without it, all M-Pesa callbacks will be rejected with 403.
4. **Verify Clerk JWT template** named `supabase` exists in the Clerk Dashboard. Without it, authenticated Supabase clients fall back to anonymous access.

---

## Security Issues NOT Fixed (Documented)

### Storage RLS Policy Mismatch (Design Inconsistency — Not a Security Hole)
Storage bucket RLS policies check `(storage.foldername(name))[1] = auth.uid()::text`, but upload paths use `listingId` as the first folder, not the user's Clerk ID. The policies are overly restrictive (not permissive) — they never match, so no authenticated user can update/delete storage objects via PostgREST. The service layer uses the service-role client for these operations after verifying ownership. Fixing the policies to match the path structure would require complex subqueries and is not a security improvement. **No action needed.**

### Rate Limiting Not Wired Up
The `checkRateLimit` function and `RATE_LIMITS` constants exist but are not called from any endpoint. This is a future enhancement, not a security issue. **No action needed for this stabilization.**
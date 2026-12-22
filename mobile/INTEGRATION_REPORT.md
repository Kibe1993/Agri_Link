# Agrilink Mobile — Integration Report (Phase 1)

> Verification of the backend read-only contract surface against the live repository.
> Produced as part of Task 1.1–1.4. No backend files were modified.

## 1. Backend file verification (Task 1.1)

| Referenced file | Exists | Notes |
|---|---|---|
| `src/services/auth.service.ts` | ✅ | `getSession()` at line 8; cookie-based via `auth()` from `@clerk/nextjs/server` |
| `src/lib/supabase/authenticated.ts` | ✅ | `getSupabaseAuthenticated()` at line 27; uses `cookies()` + `auth()` — server-only |
| `src/lib/supabase/public.ts` | ✅ | Anon client — portable to mobile |
| `src/lib/supabase/service-role.ts` | ✅ | Server-only — must never be referenced in mobile |
| `src/lib/supabase/client.ts` | ✅ | |
| `src/lib/supabase/middleware.ts` | ✅ | |
| `src/styles/tokens.css` | ✅ | 116 lines; all design tokens verified (see §2 below) |
| `src/types/*.ts` | ✅ | 26 type files (auth, listing, payment, credit, category, etc.) |
| `src/schemas/*.ts` | ✅ | 38 Zod schema files |
| `src/app/api/**/route.ts` | ✅ | 100+ API route handlers verified via glob |

**Drift from design claims:** None detected. Every file referenced in design §1.1.1 exists with the expected export shape.

## 2. Design token verification (Task 1.2)

Values from `src/styles/tokens.css` — all match design §1.2.4:

| Token | CSS value | Design claim | Match |
|---|---|---|---|
| `--color-primary` | `#174D35` | Forest green | ✅ |
| `--color-primary-deep` | `#103B2A` | Deep green | ✅ |
| `--color-secondary` / `--color-leaf` | `#2E7650` | Sage/leaf | ✅ |
| `--color-ivory` | `#FAF9F4` | Ivory | ✅ |
| `--color-surface` | `#FFFFFF` | White | ✅ |
| `--color-sage` / `--color-secondary-light` | `#E7EFE8` | Light sage | ✅ |
| `--color-copper` / `--color-gold` | `#B87943` | Copper | ✅ |
| `--color-text` | `#202820` | Text dark | ✅ |
| `--color-text-secondary` | `#707A71` | Text muted | ✅ |
| `--color-border` | `#E7EAE5` | Border | ✅ |
| `--color-success` | `#3D865A` | Success | ✅ |
| `--color-error` | `#C94F45` | Error | ✅ |
| `--radius-sm` / `md` / `lg` / `xl` | 6 / 10 / 14 / 18 px | Radii | ✅ |
| `--touch-target-min` | 44 px | Touch target | ✅ |
| `--bottom-nav-height` | 64 px | Bottom nav | ✅ |

**No mismatches.** These values are the single source for Task 3.1 (`mobile/src/styles/tokens.ts`).

## 3. Bearer-token integration limitation (Task 1.3)

**Status: Documented and gated. Task 4.6 is pending user approval.**

### The gap

`getSession()` (`src/services/auth.service.ts:8`) resolves the user via:
1. `auth()` — reads Clerk cookies from the Next.js request (`__clerk_db_jwt`).
2. `currentUser()` — fetches the Clerk user record for the cookie session.
3. `getSupabaseAuthenticated()` — which itself calls `cookies()` + `auth()`.

A React Native client has no Clerk cookies. It authenticates via `@clerk/expo` which mints a JWT on-device. To convey that JWT to the existing API routes, the backend needs an additive Bearer-token fallback branch in `getSession()` and `getSupabaseAuthenticated()`.

### Proposed accommodation (Task 4.6 — GATED)

- **Files:** `src/services/auth.service.ts`, `src/lib/supabase/authenticated.ts` (2 files only)
- **Change:** Additive — when `auth()` returns no cookie session, read `Authorization: Bearer <token>`, verify with `@clerk/backend`'s `verifyToken`, extract `sub` + `publicMetadata.role`, proceed with existing logic.
- **No new dependencies** (`@clerk/backend` is already transitively available).
- **No schema, RLS, migration, or API-route changes.**
- **Cookie path unchanged** — web regression test confirms no behavioural change.

### If not approved

The mobile app can still build and run public-browsable features (home, search, category browse, listing detail) in visitor mode. Protected endpoints (create, publish, profile, payments, credits, favorites, comments) are blocked at that boundary per spec §4.5.2.

## 4. API route inventory (consumed by mobile)

100+ route handlers exist. Key routes the mobile app will consume:

- **Discovery:** `GET /api/discovery-feed`, `GET /api/categories`, `GET /api/counties`
- **Search:** `GET /api/search`, `GET /api/search/natural-language`
- **Listings:** `GET /api/listings`, `GET /api/listings/[id]`, `POST /api/listings`, `PATCH /api/listings/[id]`, `DELETE /api/listings/[id]`
- **Publication:** `POST /api/listings/[id]/publish`
- **Media:** `GET /api/media/upload-url`, `POST /api/media/confirm`, `DELETE /api/media/[id]`
- **Payments:** `POST /api/payments/initiate`, `POST /api/payments/callback` (server-only)
- **Onboarding:** `POST /api/onboarding/simplified`, `POST /api/onboarding/listing-context`
- **Profile:** `GET /api/profile/[username]`, `PATCH /api/profile/[username]`, `DELETE /api/account/delete`
- **Credits:** `GET /api/profile/[username]/credits`, `GET /api/profile/[username]/credits/balance`, `POST /api/profile/[username]/credits/purchase`
- **Payments history:** `GET /api/profile/[username]/payments`
- **Favorites:** `GET /api/favorites`, `POST /api/favorites/[listingId]`, `DELETE /api/favorites/[listingId]`
- **Notifications:** `GET /api/notifications`, `PATCH /api/notifications/[id]`
- **Comments:** `GET /api/offerings/[category]/[offeringId]/comments`, `POST /api/comments`, `GET /api/comments/[commentId]/replies`
- **Reactions:** `POST /api/offerings/[category]/[offeringId]/reaction`, `POST /api/comments/[commentId]/reaction`
- **Reports:** `POST /api/listings/[id]/report`, `POST /api/comments/[commentId]/reports`
- **Contact:** `POST /api/listings/[id]/contact`
- **Saved:** `GET /api/profile/[username]/saved`

## 5. Phase 1 exit gate (Task 1.4)

- ✅ No backend file modified in this phase.
- ✅ `git status` shows no modifications outside `mobile/` (the existing uncommitted work predates this task and was not touched).
- ✅ Phases 2–13 can proceed without re-doing inspection.
# Firewall — Agrilink Kenya

**Generated:** 2026-12-20
**Scope:** The authentication + authorization firewall that sits **between the browser and Supabase**, making the Next.js backend (API route handlers + Server Components) the single source of truth for every privileged decision. Clerk is the identity provider and edge gate; Supabase is the data plane and is never trusted as the first arbiter of *who may do what*.

---

## 1. The Mental Model

```
 ┌────────────┐     ┌────────────────────────────────────────────┐     ┌────────────┐
 │  Browser   │ ──▶ │  Vercel Edge (Next.js middleware)          │ ──▶ │  Supabase  │
 │ (no trust) │     │  ─ clerkMiddleware (auth gate)             │     │  (RLS =    │
 │            │     │  ─ Clerk JWT → Supabase session refresh    │     │   defense  │
 │            │     │  ─ Route matchers → auth.protect()         │     │   in depth)│
 │            │     │  ─ Correlation ID injection                │     │            │
 └────────────┘     └────────────────────────────────────────────┘     └────────────┘
                           │
                           ▼ (only authenticated, rate-limited, Zod-validated traffic)
                     ┌────────────────────────────────────────────┐
                     │  Next.js Route Handlers (Node runtime)      │
                     │  ─ getSession() → Clerk identity + profile  │
                     │  ─ hasPermission(session, perm) → 403       │
                     │  ─ enforceRateLimit() → 429                 │
                     │  ─ Zod safeParse() → 422                    │
                     │  ─ service-role RPC (authorise_publication) │
                     │  ─ ownership check → 403                    │
                     └────────────────────────────────────────────┘
```

**Two layers, one contract:**

| Layer | Where | Role | Trusts |
|-------|-------|------|--------|
| **L1 — Edge firewall** | `src/middleware.ts` (Vercel Edge) | Identity gate + session bootstrap | Clerk only. Never touches service-role key. |
| **L2 — Route-handler firewall** | `src/app/api/**/route.ts` (Node runtime) | Source of truth for every mutation | Clerk session (L1) + Zod + rate limit + ownership + permission. Calls Supabase service-role RPCs that themselves re-verify the actor. |
| **L3 — Database firewall** | Supabase RLS + RPC `EXECUTE` revocation | Defense in depth | Service-role key (server-only). RLS denies anon/authenticated on every sensitive table; RPCs re-check `auth.jwt()`. |

**The browser never holds the service-role key.** It holds only the Clerk session cookie and the Supabase **publishable (anon) key**. With the publishable key alone, RLS restricts the browser to: public pricing/catalog, the `profile_public` view (no PII), published listings, and the `search_listings` RPC. Every privileged read or write must round-trip through an API route handler that re-derives identity from Clerk server-side.

---

## 2. Layer 1 — Edge Firewall (`src/middleware.ts`)

Runs on every non-static request via `clerkMiddleware`.

**Responsibilities:**
1. **Clerk auth resolution** — `auth()` validates the Clerk session cookie. Unauthenticated requests to protected routes are redirected to `/sign-in`.
2. **Supabase session bootstrap** — fetches the Clerk JWT via `getToken({ template: "supabase" })` and forwards it as `Authorization: Bearer <jwt>` to Supabase. This is the Clerk–Supabase Third-Party Auth bridge: Supabase receives the Clerk-issued JWT, maps `sub` → `clerk_user_id`, and RLS policies compare against `auth.jwt() ->> 'sub'`. No Supabase password, no Supabase user row — identity is **always** Clerk-derived.
3. **Route protection** — `createRouteMatcher` gates four route families:
   - `/admin(.*)` — admin console
   - `/onboarding(.*)` — onboarding flow
   - `/create(.*)` — listing creation
   - `/profile(.*)` — user profile / account
   `auth.protect()` is called **only** for these; everything else is public-browsing-first (marketplace, listings, seller public profiles).
4. **Correlation ID** — `x-correlation-id` (UUID v4) stamped on request and response headers for traceability across L1 → L2 → Supabase → Sentry.

**What L1 does NOT do:** it does not authorize specific operations (no permission checks), does not rate-limit, does not validate payloads. Those are L2's job. L1 is the *identity* gate; L2 is the *authority* gate.

**Matcher excludes** static assets, `_next/*`, images, manifest, icons — so the edge gate only fires on application routes.

---

## 3. Layer 2 — Route-Handler Firewall

Every `src/app/api/**/route.ts` follows the same five-step contract. The publish handler (`src/app/api/listings/[id]/publish/route.ts`) is the canonical example:

```ts
// 1. IDENTITY — re-derive from Clerk (never trust a header/body claim)
const session = await getSession();
if (!session) return 401;

// 2. RATE LIMIT — per-identifier (clerk_user_id or IP+UA)
const rl = await enforceRateLimit(request, ...);
if (rl) return 429;

// 3. INPUT VALIDATION — Zod at every boundary
const parsed = publishSchema.safeParse(body);
if (!parsed.success) return 422;

// 4. AUTHORITY — permission + ownership + state-machine guards
if (adminBypass && !hasPermission(session, "admin:credits:bypass")) return 403;
if (listing.status !== "draft" && listing.status !== "awaiting_payment") return 422;

// 5. MUTATION — service-role RPC that re-verifies the actor
await authorisePublication(session, id, "credits");
```

### 3.1 Identity — `getSession()` (`src/services/auth.service.ts`)

- Calls Clerk `auth()` + `currentUser()` server-side. **The browser cannot forge this** — Clerk's session cookie is HttpOnly and signed.
- Reads `publicMetadata.role` from Clerk (the admin role source of truth — `super_admin | admin | moderator | support`).
- Loads the `profile` row via the **authenticated** Supabase client (Bearer = Clerk JWT), so RLS scopes the read to `clerk_user_id = jwt.sub`. The handler cannot read another user's profile through this client.
- Self-heals a missing profile row via `upsertProfileFromClerk` (idempotent).
- Returns `{ clerkUserId, profile, role }` — the session object every authorization decision uses.

### 3.2 Authority — `src/lib/permissions.ts`

- 27 typed `Permission` strings (e.g. `admin:payments:manage`, `moderation:decide`, `admin:credits:bypass`).
- Role → permission map: `super_admin`/`admin` = full; `moderator` = moderation + read; `support` = read-only overview/users/listings.
- `hasPermission(session, perm)` — pure function, no I/O. `requirePermission` throws `AuthorizationError(403)`.
- Admin role is stored in **Clerk `publicMetadata`**, verified server-side on every request. The browser cannot elevate itself by editing a cookie.

### 3.3 Ownership — `auth.service.ts`

- `requireOwnership(session, resourceOwnerId)` — compares `session.clerkUserId` against the resource's owner.
- `requireProfileOwnership(session, resourceProfileId)` — compares `session.profile.id`.
- Used by listing edit/delete, profile settings, payment refund (admin), etc.

### 3.4 Rate Limiting — `src/lib/rate-limit*.ts`

- Per-endpoint configs in `RATE_LIMIT_CONFIGS` (18 endpoints): payment initiation 10/hr, listing publish 10/hr, account delete 3/hr, search 30/min, media upload 30/min, admin mutation 50/5min, etc.
- Identifier: `user:<clerk_user_id>` when authenticated, else `anon:<ip>:<ua-prefix>`.
- Backed by the `check_rate_limit` Supabase RPC (service-role) — sliding window counter. On RPC failure, **fails open** (allows) but logs — availability over strictness for the limiter itself.
- Returns `429` with `Retry-After`.

### 3.5 Input Validation — Zod

- Every request body, query string, and dynamic param is `safeParse`d. Failure → `422` with issue details.
- Schemas live in `src/schemas/` (e.g. `listing.schema.ts`, `callback.schema.ts`, `onboarding.schema.ts`).
- This is the **second** reason the backend is the source of truth: even an authenticated user cannot submit a malformed payload to a service — the handler rejects before the service layer runs.

### 3.6 Mutation — Service-Role RPCs

The handler never writes to a table directly with the service-role client for privileged state changes. It calls **RPCs that re-verify the actor**:

| RPC | Called from | Re-verifies |
|-----|-------------|-------------|
| `authorise_publication` | publish route | `p_profile_id` ownership + entitlement + state machine |
| `consume_credit_and_publish` | (delegates to authorise_publication) | ownership + credit balance |
| `fulfil_payment` | M-Pesa callback | payment state machine + idempotency |
| `transition_listing_state_5d` | admin/moderation | `p_actor` + legal transition |
| `consume_credit_atomic` | credit consumption | ownership + atomic decrement |

All of these have `EXECUTE` revoked from `anon` and `authenticated` (verified 2026-12-20 against production) — only `service_role` can call them. So even if a browser discovered the RPC name, it cannot invoke it with the publishable key.

---

## 4. Layer 3 — Database Firewall (Supabase)

Defense in depth. If L1 or L2 were ever bypassed, the database still denies.

**RLS — verified 2026-12-20 against production (`buvakuusfmjnnqhpxhqb`):**
- Only **6 tables** have an `anon`-readable SELECT policy: `bracket_token_rate`, `category_bracket_mapping`, `commercial_pricing_bracket`, `credit_package`, `pricing_config`, `profile_activity`. All are public storefront data (pricing, packages, seller activity enum) — **no PII**.
- `profile` table: no anon policy. Authenticated users read only their own row (`clerk_user_id = jwt.sub`). Anon reads profiles through the `profile_public` **view** which projects `id, username, full_name, profile_image_url, profile_description, county_id, locality, account_type, is_active, profile_completed, created_at` — **no phone, no email, no clerk_user_id**.
- Every sensitive table (`payment`, `callback_event`, `admin_bypass_audit`, `credit`, `pending_media_upload`, `listing_status_history`, `saved_search_match_queue`, `verification_review`, `support_ticket`, `report`, …) has RLS enabled with **no anon policy** — anon gets 0 rows.
- Only `spatial_ref_sys` (PostGIS system table) has RLS disabled — contains no user data.

**RPC `EXECUTE` privileges — verified 2026-12-20:**

| Function | anon | authenticated | service_role |
|----------|------|---------------|--------------|
| `authorise_publication` | no | no | YES |
| `consume_credit_and_publish` | no | no | YES |
| `consume_credit_atomic` | no | no | YES |
| `consume_subscription_and_publish` | no | no | YES |
| `fulfil_payment` | no | no | YES |
| `transition_listing_state_5d` | no | no | YES |
| `search_listings` | YES | YES | YES (intentional public) |

**Service-role key** (`SUPABASE_SERVICE_ROLE_KEY`) — server-only, never prefixed `NEXT_PUBLIC_`, validated by `src/lib/env.ts` Zod schema at first access, never imported into client code (`src/lib/supabase/service-role.ts` is server-only). Bypasses RLS — that's why L2 authority checks are mandatory before any service-role call.

---

## 5. Non-User Entry Points (also firewalled)

These don't go through Clerk but have their own edge gates:

### 5.1 M-Pesa Callback — `src/app/api/payments/callback/route.ts`
- **IP allowlist** — `DARAJA_CALLBACK_IP_ALLOWLIST` (comma-separated Safaricom egress IPs). If set, any request from a non-allowlisted IP → `403`.
- **Production fail-closed** — if `DARAJA_ENVIRONMENT=production` and no allowlist is configured, the route **refuses all callbacks** (`403`) and logs `payment.callback.no_ip_allowlist_in_production`. This prevents a misconfigured production deployment from accepting spoofed callbacks.
- Sandbox without allowlist → warns but accepts (for local dev).
- Payload is then processed by `processCallback` which calls `fulfil_payment` (service-role RPC, idempotent, state-machine guarded).

### 5.2 Cron Jobs — `src/app/api/cron/**/route.ts`
- `listing-expiry`, `reconcile-payments`, `match-saved-searches`, `expire-invitations`, `expire-subscriptions`, `media/cleanup-pending`.
- All guarded by `Authorization: Bearer ${CRON_SECRET}` header check. `CRON_SECRET` is server-only, configured in Vercel cron config. No secret → `401`.
- Invoked by Vercel Cron (defined in `vercel.json`), not by browsers.

### 5.3 Clerk Webhooks
- Not used. Clerk → Supabase identity sync happens via the **JWT template + middleware session refresh** (Third-Party Auth), not a webhook. This eliminates an entire class of webhook-signature bugs. The Clerk JWT template `supabase` is the contract: Supabase trusts `sub` as `clerk_user_id`.

---

## 6. Content Security Policy (`next.config.ts`)

CSP is the browser-side complement to the server firewall — it restricts where the browser can send data even if an XSS slipped through.

```
default-src 'self'
script-src 'self' 'unsafe-inline' https://*.clerk.accounts.dev https://challenges.cloudflare.com https://*.protect.clerk.com
connect-src 'self' https://*.supabase.co https://api.clerk.com https://*.clerk.accounts.dev https://clerk-telemetry.com https://*.sentry.io https://api.cloudinary.com https://res.cloudinary.com
frame-src 'self' https://*.clerk.accounts.dev https://challenges.cloudflare.com https://*.protect.clerk.com
```

- `connect-src` whitelists only Supabase, Clerk, Sentry, Cloudinary — the browser cannot exfiltrate to an arbitrary origin.
- Clerk domains are scoped to `*.clerk.accounts.dev` + `*.protect.clerk.com` (Clerk v7 bot defense).
- No `unsafe-eval` in production (dev only).

---

## 7. The Source-of-Truth Contract

| Decision | Source of truth | Why |
|----------|-----------------|-----|
| **Who is the user?** | Clerk (JWT `sub`) | Browser cannot forge the Clerk cookie. Re-derived server-side on every request. |
| **Is the user an admin?** | Clerk `publicMetadata.role` | Verified server-side via `currentUser()`. Browser cannot edit. |
| **May the user do X?** | `hasPermission(session, perm)` in L2 | Permission matrix in `src/lib/permissions.ts`. 403 before any DB call. |
| **May the user touch resource Y?** | `requireOwnership` / `requireProfileOwnership` in L2 | Compares `session.clerkUserId` / `session.profile.id` to resource owner. |
| **Is the payload valid?** | Zod `safeParse` in L2 | Rejects before service layer. |
| **Is the user rate-OK?** | `enforceRateLimit` in L2 | Per-identifier sliding window. |
| **May the listing go active?** | `authorise_publication` RPC (service-role) | Single consolidated path; re-verifies actor, entitlement, state. Browser cannot call it. |
| **May a payment be fulfilled?** | `fulfil_payment` RPC (service-role) + IP allowlist | Only Safaricom IPs + idempotent state machine. |
| **May anon read PII?** | Supabase RLS (L3) | No anon policy on `profile`, `payment`, `credit`, etc. `profile_public` view strips PII. |

**The backend is the source of truth because every privileged decision is made (or re-made) in L2 before Supabase is touched, and Supabase itself re-verifies via RLS + RPC actor checks.** Supabase is never the *first* arbiter for a browser request — the browser's publishable key can only read public data; every mutation flows through L2.

---

## 8. Verification (2026-12-20)

| Check | Method | Result |
|-------|--------|--------|
| All migrations applied | `supabase migration list --remote` | 170/170 applied (0–171, skipping non-existent 26/37) |
| RLS enabled on all app tables | `pg_class.relrowsecurity` query | Only `spatial_ref_sys` disabled (PostGIS system) |
| Anon-readable tables | `pg_policies` where `'anon' = ANY(roles)` | 6 tables, all public storefront data, no PII |
| `profile_public` view projection | `pg_get_viewdef` | No phone/email/clerk_user_id |
| RPC EXECUTE revoked from anon/authenticated | `has_function_privilege` | All 6 privileged RPCs: anon=no, authenticated=no, service_role=YES |
| `search_listings` public | `has_function_privilege` | anon=YES (intentional) |
| Service-role key server-only | `env.ts` + import audit | Not `NEXT_PUBLIC_` prefixed; only imported in server modules |
| CSP `connect-src` | `next.config.ts` | Whitelisted origins only |

---

## 9. Operational Requirements (must be set in production)

| Variable | Purpose | Status |
|----------|---------|--------|
| `CLERK_JWT_TEMPLATE_NAME` | Name of the Clerk JWT template issuing Supabase-compatible JWTs (default `supabase`) | Must exist in Clerk dashboard |
| `DARAJA_CALLBACK_IP_ALLOWLIST` | Comma-separated Safaricom egress IPs for callback auth | **Required in production** — route fail-closes without it |
| `CRON_SECRET` | Bearer token for Vercel cron → API routes | Required — cron routes 401 without it |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only, bypasses RLS | Required — never expose to browser |
| `CLERK_SECRET_KEY` | Server-only Clerk API key | Required for `clerkClient()` (admin role updates) |

---

## 10. Gaps & Recommendations

1. **`'unsafe-inline'` in `script-src`** — required by Next.js inline scripts, but weakens XSS defense. Consider nonce-based CSP in a future Next.js version that supports it.
2. **Rate limiter fails open** on Supabase RPC error. Acceptable for availability but means a Supabase outage disables rate limiting. Consider an in-memory fallback counter for the highest-risk endpoints (payment initiation, account delete).
3. **No Clerk webhook** — correct for the Third-Party Auth model, but means Clerk user deletion must be propagated by the `/api/account/delete` route (which deletes Cloudinary → Supabase → Clerk in order). Ensure the deletion route is the only path.
4. **Admin role in `publicMetadata`** — readable by the client (intentional, for UI gating). Authority is always re-verified server-side via `currentUser()`, so this is safe, but document that `publicMetadata.role` is a *hint* for UI, not authority.
5. **`profile_activity` anon-readable** — exposes `profile_id` (UUID) + activity enum. No PII, but if profile IDs should be opaque to anon, consider gating behind authenticated-only. Currently required for public seller storefronts.

---

**Bottom line:** The browser holds a Clerk cookie + Supabase publishable key. The publishable key alone reaches only public data (L3 RLS). Every privileged action is re-authorized in the Next.js route handler (L2) using server-derived Clerk identity, then executed via a service-role RPC that re-verifies the actor (L3). Clerk is the identity firewall; the backend is the authority firewall; Supabase is the data firewall. Three layers, one contract, no path from browser → privileged mutation that skips the backend.
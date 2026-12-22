# Agrilink Kenya — DDoS, Bot Attack & Abuse Mitigation

> How the application is designed to fight DDoS, bot attacks, spam, and abuse across every layer of the stack.

---

## 1. Edge / Platform-Level Protection

### Vercel Automatic DDoS Mitigation
The app is hosted on Vercel, which provides automatic L3/L4 DDoS mitigation at the edge network. No explicit `vercel.json` DDoS config is needed — this is platform-default. Volumetric attacks, SYN floods, and protocol-level attacks are absorbed before they reach the application runtime.

### HSTS Preload
`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` — browsers enforce HTTPS for 2 years across all subdomains and are eligible for the browser preload list. Prevents SSL-stripping man-in-the-middle attacks.

### X-Powered-By Removed
`poweredByHeader: false` in `next.config.ts` — the `X-Powered-By: Next.js` header is suppressed, hiding the server framework from fingerprinting tools.

---

## 2. Content-Security-Policy (CSP)

**File:** `next.config.ts:68-84`

A strict CSP prevents injection attacks (XSS, data exfiltration) that bots commonly attempt:

| Directive | Value | Protection |
|---|---|---|
| `default-src` | `'self'` | Baseline: only same-origin resources |
| `script-src` | `'self' 'unsafe-inline' [dev: 'unsafe-eval'] clerk.accounts.dev challenges.cloudflare.com *.protect.clerk.com` | Scripts from self, Clerk, and Cloudflare Turnstile bot challenge |
| `frame-ancestors` | `'none'` | Page cannot be embedded in any frame — clickjacking prevention |
| `frame-src` | `'self' clerk.accounts.dev challenges.cloudflare.com *.protect.clerk.com` | Frames for Clerk auth and Cloudflare bot challenges |
| `object-src` | `'none'` | No `<object>`/`<embed>` plugins — blocks Flash/plugin-based attacks |
| `base-uri` | `'self'` | `<base>` tag restricted to same origin |
| `form-action` | `'self'` | Forms can only submit to same origin — prevents CSRF data exfiltration |
| `connect-src` | self, Supabase, Clerk, Sentry, Cloudinary, Unsplash only | Restricts XHR/fetch to known endpoints |
| `upgrade-insecure-requests` | — | Forces HTTP → HTTPS upgrade |

### Additional Security Headers
| Header | Value | Protection |
|---|---|---|
| `X-Frame-Options` | `DENY` | Clickjacking (superseded by `frame-ancestors: none`) |
| `X-Content-Type-Options` | `nosniff` | MIME-type sniffing prevention |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Prevents referrer leakage to third parties |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), browsing-topics=(), interest-cohort=()` | Disables device APIs and Google's tracking APIs |

### Image Remote Patterns Whitlist
`next.config.ts:13-39` — `next/image` only loads from `*.supabase.co`, `images.unsplash.com`, `img.clerk.com`, `images.clerk.dev`, `res.cloudinary.com`. All other remote image URLs are rejected.

---

## 3. Rate Limiting (Application-Level)

### Core Engine
**File:** `src/lib/rate-limit.ts`

- `checkRateLimit()` calls a Supabase RPC `check_rate_limit` with `p_identifier`, `p_endpoint`, `p_max`, `p_window_minutes`.
- Uses the service-role client — the RPC is revoked from `public`, `anon`, and `authenticated` roles (only `service_role` can call it).
- **Fail-open policy**: if the RPC errors (e.g., Supabase outage), the request is allowed. This prevents a database outage from locking out all users, but means rate limiting is best-effort, not hard-enforcement.

### Per-Endpoint Configurations
**File:** `src/lib/rate-limit-middleware.ts:40-65`

24 named endpoint configs with tailored limits:

| Endpoint | Max | Window | Purpose |
|---|---|---|---|
| `PAYMENT_INITIATION` | 10 | 60 min | Prevent payment flooding |
| `SEARCH` | 30 | 1 min | Prevent search scraping |
| `LISTING_CREATE` | 20 | 60 min | Prevent listing spam |
| `LISTING_PUBLISH` | 10 | 60 min | Prevent publication abuse |
| `IMAGE_UPLOAD` / `MEDIA_UPLOAD` | 20-30 | 1-60 min | Prevent storage abuse |
| `CONTACT` | 10 | 60 min | Prevent contact spam |
| `COMMENT_CREATE` | 30 | 60 min | Prevent comment flooding |
| `REACTION_TOGGLE` | 120 | 5 min | Prevent reaction bot storms |
| `ONBOARDING_SUBMIT` | 5 | 60 min | Prevent onboarding abuse |
| `ACCOUNT_DELETE` | 3 | 60 min | Prevent destructive action spam |
| `ADMIN_MUTATION` | 50 | 5 min | Admin rate ceiling |
| `FAVORITE_TOGGLE` | 60 | 5 min | Prevent favorite bot storms |
| `REPORT_SUBMIT` | 10 | 60 min | Prevent report abuse |
| `COMMENT_REPORT` | 10 | 60 min | Prevent report spam |
| `COMMENT_MODERATION` | 100 | 5 min | Moderation action ceiling |

### Anonymous Client Fingerprinting
**File:** `src/lib/rate-limit-middleware.ts:15`

Anonymous (unauthenticated) clients are identified by `anon:${ip}:${userAgent.slice(0,50)}` — combining IP address with the first 50 characters of the User-Agent string. This:
- Distinguishes individual clients behind shared NATs/proxies (e.g., a university network).
- Prevents a single IP from exhausting the rate limit for all its users.
- Still rate-limits individual abusive bots.

When rate limit is exceeded, the API returns **HTTP 429** with a `Retry-After` header.

### Deployment
Rate limiting is applied across **30+ API routes** — payments, listings, comments, reactions, offerings, media, profile, onboarding, notifications, favorites, search, reports, admin mutations, and more.

---

## 4. Bot Detection & Challenge

### Cloudflare Turnstile (via Clerk)
**File:** `next.config.ts:71,76`

The CSP allows `https://challenges.cloudflare.com` and `https://*.protect.clerk.com` in `script-src` and `frame-src`. This enables Clerk's built-in bot protection, which uses Cloudflare Turnstile challenges to detect and block automated bots on auth flows (sign-in, sign-up). Bots that fail the challenge are blocked from creating accounts or logging in.

### Comment Spam Filtering
**File:** `src/lib/comment-filter-patterns.ts`, `src/services/comment-filter.service.ts`

A multi-layered spam detection system for user-generated content:

1. **Text normalisation**: Decodes HTML entities, strips HTML tags, converts leetspeak (0→o, 1→i, 3→e, 4→a, 5→s, 7→t) — defeats obfuscation attempts.
2. **Pattern detection**: Detects Kenyan phone numbers, URLs, promotional phrases ("contact me", "catalogue", pricing), and unrelated offers.
3. **Duplicate detection**: SHA-256 hash of normalised text, checked against a 60-minute window — blocks repeated spam.
4. **Listing circumvention**: Blocks comments that promote a different listing (prevents using comments as a free advertising channel).
5. **Contact solicitation**: Blocks comments that contain both a phone number AND a URL together.
6. **Fail-closed**: On internal error, the comment is **blocked** (`allowed: false`) — better to reject than to let spam through.
7. **PII redaction**: Phone/email/URL replaced with `[PHONE]`/`[EMAIL]`/`[URL]` before logging.

---

## 5. Authentication & Authorization

### Clerk v7 Authentication
**File:** `src/middleware.ts`, `src/services/auth.service.ts`

- **Protected routes**: `/admin(.*)`, `/onboarding(.*)`, `/create(.*)`, `/profile(.*)` require authentication. Unauthenticated users are redirected to Clerk sign-in.
- **Server-side role verification**: Admin roles (`super_admin`, `admin`, `moderator`, `support`) are stored in Clerk `publicMetadata.role` and verified server-side. Never trusted from the client.
- **Bot protection on auth flows**: Clerk's built-in bot detection uses Cloudflare Turnstile challenges on sign-in/sign-up.

### RBAC Permissions System
**File:** `src/lib/permissions.ts`

4 roles with 28 fine-grained permissions:

| Role | Permissions | Scope |
|---|---|---|
| `super_admin` | All 28 | Full access |
| `admin` | All 28 | Full access |
| `moderator` | 11 | Moderation + read-only admin |
| `support` | 3 | Overview + users + listings read |

Every admin API route calls `requirePermission()` with a specific permission. Returns 403 if missing.

### Ownership Enforcement
- Profile routes check `session.profile?.username !== username` (403).
- Listing/comment/organisation routes check ownership at the service layer.
- `requireOwnership()` / `requireProfileOwnership()` throw 403 on mismatch.

---

## 6. Supabase Row-Level Security (RLS)

**297 RLS policy definitions** across migrations. Every table storing user data has RLS enabled.

### Key RLS Protections

| Protection | Migration | How |
|---|---|---|
| PII protection | 105 | `profile_public` view exposes only safe columns; broad public-read policy dropped from `profile` table |
| Soft-delete hiding | 176 | `RESTRICTIVE` policy filters `deleted_at IS NOT NULL` — ANDs with all permissive policies |
| Column-level security | 125 | Trigger blocks non-service-role from setting state columns (`payment_state`, `verification_state`, etc.) |
| Media visibility | 134 | Media on draft/suspended listings not visible to anonymous users |
| Backend table lockdown | 133 | System tables (`behavioural_event`, `recommendation`, etc.) writable only by `service_role` |
| Audit log admin-only | 100 | RLS uses `is_admin()` — non-admins get zero rows |
| Storage RLS | 104 | Storage objects scoped to owning profile, not mismatched user ID |
| Comment/reaction scoping | 188-193 | Comments public only if `status = 'visible'`; reactions/reports scoped to owner |

### Three-Tier Supabase Client

| Tier | Key | RLS | Use Case |
|---|---|---|---|
| `getSupabasePublic()` | anon | Enforced | Public reads |
| `getSupabaseAuthenticated()` | Clerk JWT | Enforced | User-scoped operations |
| `getSupabaseServiceRole()` | service role | Bypassed | Server-only privileged ops |

The service-role client is never imported into client code.

### RPC Access Revocation
Sensitive RPCs (`fulfil_payment`, `transition_listing_status`, `consume_credit_atomic`, `check_rate_limit`, etc.) have `REVOKE EXECUTE` from `public`, `anon`, and `authenticated` roles. Only `service_role` can call them.

### SECURITY DEFINER Search Path Hardening
All `SECURITY DEFINER` functions have `search_path = public, pg_catalog` — prevents search path hijacking attacks.

---

## 7. Webhook & Callback Security

### Clerk Webhook (Svix Signature Verification)
**File:** `src/app/api/webhooks/clerk/route.ts`

- Requires `CLERK_WEBHOOK_SECRET`.
- Verifies `svix-id`, `svix-timestamp`, `svix-signature` headers using Svix HMAC verification.
- Reads raw payload as text (not JSON) to preserve exact bytes for signature.
- Returns 400 on invalid signature.

### M-Pesa Callback (IP Allowlist)
**File:** `src/app/api/payments/callback/route.ts`

- If `DARAJA_CALLBACK_IP_ALLOWLIST` is set: only listed IPs can call the callback (403 otherwise).
- If not set **and** production: **rejects all requests** (fail-closed). This prevents spoofed payment callbacks in production.
- If not set and sandbox: warns but allows (development convenience).

> Note: Daraja (Safaricom) does not cryptographically sign callbacks — IP allowlist is the accepted industry approach.

### Cron Job Authentication
All 8 cron routes check `authorization === Bearer ${CRON_SECRET}` — returns 401 if missing or mismatched. Only Vercel's cron scheduler can invoke them.

---

## 8. Input Validation & Safe Error Handling

### Zod at Every API Boundary
Every API route parses and validates the request body with a Zod schema (`schema.safeParse(body)`). On failure, returns 422 with validation errors. Schemas enforce:
- String min/max lengths
- Enums (constrained choices)
- Numeric ranges
- UUID format
- Nested object structures

### Safe Error Handling
**File:** `src/lib/safe-error.ts`

- Maps database error codes to generic user-facing messages (e.g., `23505` → "This already exists", `42501` → "You do not have permission").
- Logs the raw error internally for debugging.
- Returns only safe messages to the client — no internal details leaked.

### PII-Redacting Logger
**File:** `src/lib/logger.ts`

Redacts keys matching `/phone|secret|token|password|key|mpesa_code|checkout_request_id|account_reference|authorization/i` — replaces values with `[REDACTED]` before logging.

---

## 9. Publication & Payment Security

### Single Authoritative Publication Path
**File:** `src/services/publication-authorisation.service.ts`

- Listings cannot be published by submitting `status: 'active'` from the client.
- Publication is server-only, atomic, and audited via the `authorise_publication` RPC.
- Serialised via `FOR UPDATE` row lock — prevents race conditions.
- `transition_listing_status` refuses initial publication from draft → active. Must use `authorise_publication`.

### Payment Idempotency
**File:** `src/services/payment.service.ts`

- Idempotency check: detects existing successful/pending payments before initiating new.
- STK push timeout (2 minutes) — rejects duplicates within window.
- Duplicate payment prevention via unique constraint (DB error 23505 → 409 Conflict).

### Daraja Client Hardening
**File:** `src/lib/daraja-client.ts`

- Retry with exponential backoff: max 3 retries, 500ms base delay.
- Timeouts: 10s OAuth, 30s STK Push, 15s query, 30s reversal — prevents hanging requests.
- Phone number normalisation to 254 format.
- Transaction description truncated to 13 chars (Daraja limit).

---

## 10. Monitoring & Incident Response

### Correlation IDs
**File:** `src/middleware.ts`, `src/lib/correlation.ts`

UUID generated per request in middleware, injected into request and response headers. All log entries include the correlation ID — enables tracing a single request across services for incident investigation.

### Sentry Error Monitoring
**Files:** `sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`

- Client: `maskAllText: true`, `blockAllMedia: true` — replays mask all text and block all media (maximum privacy).
- Server/Edge: `tracesSampleRate: 0.1`.
- Ignores `NEXT_NOT_FOUND` and `NEXT_REDIRECT` (noise reduction).

### Audit Logging
**File:** `src/services/audit.service.ts`

Tamper-evident record of admin actions with before/after states and reason. RLS restricts reads to admins only.

### Anonymous Visitor Tracking (Privacy-Preserving)
**File:** `src/app/api/listings/[id]/contact/route.ts:14-18`

SHA-256 hash of IP + User-Agent — irreversible. Used for rate limiting and analytics without storing raw IPs.

---

## 11. Environment Variable Validation

**File:** `src/lib/env.ts`

- Zod schema validates 40+ environment variables at first access.
- Secrets: `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `DARAJA_*`, `CRON_SECRET`, `CLOUDINARY_API_SECRET` — all validated as strings.
- Numeric env vars coerced with bounds (e.g., `INTERACTIVITY_MAX_COMMENT_LENGTH`: 100-5000).
- Fails fast on misconfiguration — throws with all validation issues.

---

## 12. Defense-in-Depth Summary

```
┌─────────────────────────────────────────────────────────┐
│  Layer 1: Edge / Platform                                │
│  Vercel L3/L4 DDoS mitigation, HSTS, CSP, security headers│
├─────────────────────────────────────────────────────────┤
│  Layer 2: Middleware                                      │
│  Clerk auth gate, correlation IDs, Supabase session       │
├─────────────────────────────────────────────────────────┤
│  Layer 3: Rate Limiting                                   │
│  24 endpoint configs, per-user + per-IP+UA, HTTP 429      │
├─────────────────────────────────────────────────────────┤
│  Layer 4: Bot Detection                                   │
│  Cloudflare Turnstile (via Clerk), comment spam filtering  │
├─────────────────────────────────────────────────────────┤
│  Layer 5: Authentication & Authorization                  │
│  Clerk v7, 4-role RBAC (28 permissions), ownership checks │
├─────────────────────────────────────────────────────────┤
│  Layer 6: Data Layer (RLS)                                │
│  297 RLS policies, column-level security, RPC revocation   │
├─────────────────────────────────────────────────────────┤
│  Layer 7: Input Validation                                │
│  Zod at every API boundary, safe error handling            │
├─────────────────────────────────────────────────────────┤
│  Layer 8: Webhook/Callback Security                       │
│  Svix signatures, IP allowlist, cron Bearer secret         │
├─────────────────────────────────────────────────────────┤
│  Layer 9: Monitoring & Audit                              │
│  Sentry, correlation IDs, PII-redacted logs, audit trail   │
└─────────────────────────────────────────────────────────┘
```

---

## Known Gaps & Trade-offs

| Gap | Reason | Risk |
|---|---|---|
| No explicit captcha/honeypot component in code | Clerk's built-in bot protection (Cloudflare Turnstile) handles this on auth flows | Bot attacks on non-auth endpoints rely on rate limiting |
| No cryptographic signature on M-Pesa callbacks | Daraja (Safaricom) does not sign callbacks — IP allowlist is the accepted approach | If allowlist is misconfigured, spoofed callbacks could be accepted (mitigated by fail-closed in production) |
| Rate limiting is fail-open | Prevents Supabase outage from locking out all users | A prolonged DB outage disables rate limiting |
| No explicit DDoS config in `vercel.json` | Vercel provides automatic edge-level DDoS mitigation | Platform-level protection only; no app-level DDoS config |
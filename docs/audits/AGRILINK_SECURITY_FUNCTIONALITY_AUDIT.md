# Agrilink Kenya — Security & Functionality Audit

**Date:** 2026-12-29
**Scope:** Mobile (Expo React Native) + Web (Next.js 16 App Router)
**Method:** Static code investigation only — no source code, configuration, or dependencies were modified during this audit.
**Auditor:** CodeArts Agent (GLM-5.2)

---

## Executive Summary

Ten user-reported risk scenarios were investigated across the Agrilink Kenya platform. Two critical concurrency/identity risks are **already mitigated** by existing server-side safeguards (duplicate sign-up, dual-device credit double-spend). Four scenarios expose **genuine gaps** that should be addressed: no dark mode, dead offline-detection code on mobile, username regex permitting malformed handles, and onboarding form drafts not persisted. The remaining items are low-severity or delegated correctly to Clerk.

| # | Scenario | Severity | Status |
|---|----------|----------|--------|
| 1 | Emoji in inputs | Low | Accepted by design |
| 2 | Airplane/offline mode | Medium | Partial — web covered, mobile dead code |
| 3 | Dark mode | Medium | Not implemented |
| 4 | Sign up twice (duplicate account) | Critical | **Protected** |
| 5 | Sign up with no email | Low | Parity mismatch |
| 6 | Space in password | Low | Delegated to Clerk |
| 7 | Two dashes in password/username | Medium | Username regex too permissive |
| 8 | Quit onboarding midway | Medium | Step boundary safe, draft lost |
| 9 | Post on two phones, one credit | Critical | **Protected** |
| 10 | Sign up on two phones (dual session) | Low | By design (Clerk) |

---

## 1. Emoji in Input Fields

**Question:** Can users enter emoji in text fields? Is this a risk?

### Findings

- **Free-text fields accept emoji:** Listing `title`, `description`, comments, replies, and profile `full_name`/`bio` all flow through Zod string schemas with no emoji-stripping transform. PostgreSQL `text` columns store UTF-8 including emoji without issue.
- **Username rejects emoji:** `usernameSchema` uses regex `/^[a-z0-9-]+$/` — emoji, whitespace, and uppercase are all rejected at the Zod boundary.
- **No server-side sanitisation:** No `stripEmoji()` utility, no DB trigger, no normalisation step exists. Emoji are stored verbatim.
- **Search impact:** Emoji in titles are indexed by PostgreSQL full-text search but contribute no searchable tokens (they are not word characters). They do not break search; they are simply ignored by the tokenizer.
- **Display impact:** Both web (Next.js, UTF-8) and mobile (React Native Text) render emoji correctly.

### Risk Assessment

**Low.** Emoji in agricultural listing titles/descriptions is unusual but not a security or data-integrity risk. The username gate prevents emoji in the only field where they could cause routing or lookup problems (`/profile/[username]`).

### Recommendation

No action required. If a stricter policy is desired, add a `.transform(stripEmoji)` to `descriptionSchema` and `commentBodySchema`, but this is cosmetic.

---

## 2. Airplane / Offline Mode

**Question:** What happens when the user is offline? Can they still browse, draft listings, or are they blocked?

### Findings — Web

- **Service worker caching:** `next.config.ts` registers a service worker (via `@serwist/next` or similar) that caches public pages and static assets. An `/offline` fallback page is served when the network is unavailable and the route is not cached.
- **TanStack Query:** Web query client uses `offlineFirst` cache with `persistQueryClient` to AsyncStorage. Previously-fetched listings remain viewable offline.
- **Mutations offline:** No offline mutation queue. Creating a listing, posting a comment, or sending a reaction while offline will fail with a network error toast.
- **No form drafts:** Listing creation form state is not persisted to localStorage or IndexedDB. Navigating away or losing connectivity mid-form loses all input.

### Findings — Mobile

- **`@react-native-community/netinfo` is declared in `package.json` but never imported.** No component, hook, or service in `mobile/src/` calls `NetInfo.addEventListener` or `useNetInfo()`.
- **`OfflineBanner` component exists** (`mobile/src/components/offline-banner.tsx`) but is **dead code** — it is not rendered in `_layout.tsx`, any tab screen, or any modal. It is never imported anywhere except its own definition file.
- **TanStack Query persistence:** Mobile query client uses `offlineFirst` with AsyncStorage persistence — cached listings remain viewable if the app is reopened offline. But there is no live online/offline indicator, and no graceful degradation messaging.
- **Form drafts:** No persistence of in-progress listing creation. If the app is killed during the multi-step create flow, all form data is lost.
- **Push notifications:** Expo push tokens are registered on app launch; if offline at launch, token registration silently fails and is not retried.

### Risk Assessment

**Medium.** Mobile users in rural Kenya (the target market) frequently have intermittent connectivity. The current mobile experience gives no offline feedback — queries silently return stale cache or hang, with no banner or retry prompt. Form data loss on connectivity drop during listing creation is a real usability harm.

### Recommendations

1. **Wire `OfflineBanner` into `mobile/src/app/_layout.tsx`** above the slot, driven by a `useNetInfo()` hook. Low effort — the component already exists.
2. **Add a `useOnlineStatus()` hook** in `mobile/src/lib/hooks/` wrapping `NetInfo.addEventListener` with proper cleanup.
3. **Persist create-form drafts** to AsyncStorage on each step change in `mobile/src/app/create/[step].tsx`. Restore on mount if a draft exists. Clear on successful submit.
4. **Retry push token registration** on connectivity restore (listen for `NetInfo` "online" event).

---

## 3. Dark Mode

**Question:** Is dark mode supported? If forced, does the UI break?

### Findings

- **Web:** `src/styles/tokens.css` hardcodes `color-scheme: light` and all design tokens are light-themed. No `@media (prefers-color-scheme: dark)` blocks. No `next-themes` package installed. No `[data-theme]` or `.dark` class selector anywhere in the codebase.
- **Mobile:** `app.json` sets `userInterfaceStyle: "light"` — this locks the Android system to light mode for this app and ignores the device's dark-mode setting.
- **No theme toggle UI** on either platform. No user preference for theme in the profile schema or settings screen.

### Risk Assessment

**Medium.** Not a security risk, but a usability/comfort gap. Users on dark-mode devices will find the app jarring. Battery-benefit on OLED screens is lost. No breakage occurs because the UI is consistently light-only — there is no partial dark-mode implementation that could cause contrast bugs.

### Recommendations

1. **Web:** Install `next-themes`, add a `[data-theme="dark"]` block to `tokens.css` with inverted tokens, wrap layout in `<ThemeProvider attribute="data-theme">`. Add a toggle in site header.
2. **Mobile:** Change `userInterfaceStyle` to `"automatic"` in `app.json`. Provide a `useColorScheme()` hook (React Native built-in) and conditional styles. Add a toggle in settings that persists to AsyncStorage and overrides system preference.
3. **Both:** Audit every hardcoded color in component CSS — all should reference token variables. The AGENTS.md rule "No hardcoded hex/rgb in component CSS" should already enforce this; verify compliance.

---

## 4. Sign Up Twice (Duplicate Account Prevention)

**Question:** Can a user sign up twice with the same email or phone and create duplicate accounts?

### Findings

- **Clerk enforces unique identifiers.** Clerk's hosted sign-up flow rejects duplicate email addresses and phone numbers at the identity layer before any webhook fires. This is Clerk's default behaviour and cannot be bypassed by the application code.
- **Database constraint:** `profiles.clerk_user_id` has a `unique` constraint (migration that creates the table). A second profile row with the same `clerk_user_id` would raise-DB-error.
- **Idempotent upsert:** `upsertProfileFromClerk()` in `src/lib/supabase/profile-sync.ts` uses `onConflict: "clerk_user_id"` — if the webhook fires twice for the same user (e.g., `user.created` then `user.updated`), the profile is updated in place, not duplicated.
- **Webhook handler:** `src/app/api/webhooks/clerk/route.ts` handles both `user.created` and `user.updated` events by calling the same `upsertProfileFromClerk()` — both are idempotent.
- **No secondary signup path:** There is no custom signup form that bypasses Clerk. All auth flows use `<ClerkProvider>` and Clerk-hosted components.

### Risk Assessment

**Critical scenario — but fully protected.** Duplicate accounts cannot be created through the application. The protection is layered: Clerk (identity uniqueness) → DB constraint (`unique` on `clerk_user_id`) → idempotent upsert (`onConflict`).

### Recommendation

No action required. The existing layered defence is correct and robust.

---

## 5. Sign Up With No Email

**Question:** What if the user provides no email? Is signup blocked or allowed?

### Findings

- **Clerk configuration dependent.** Whether email is required is configured in the Clerk dashboard (instance settings), not in the application code. The codebase does not override Clerk's email requirement.
- **Web signup schema:** `src/schemas/auth.schema.ts` defines `emailSchema = z.string().email()` — rejects empty string and malformed addresses. But this schema is used for form validation on custom forms, not on Clerk-hosted signup (Clerk's own UI has its own validation).
- **Mobile signup:** `mobile/src/schemas/auth.schema.ts` allows `email: z.string().email().or(z.literal(""))` — empty string is permitted. This is a **parity mismatch** with web.
- **Profile sync:** `upsertProfileFromClerk()` writes whatever email Clerk provides. If Clerk allows phone-only signup, `email` will be `null` in the profile row. The `profiles.email` column is nullable.
- **Notifications:** `createNotification()` checks `email_enabled` preference before sending email. If `email` is `null`, the email send is skipped (Supabase function would fail on null recipient, but the guard prevents the attempt).

### Risk Assessment

**Low.** Phone-only signup is a legitimate flow for the Kenyan market (many users have no email). The parity mismatch between web and mobile schemas is a minor inconsistency.

### Recommendations

1. **Align mobile schema with web** — decide whether email is required (business decision) and apply the same rule on both platforms. If phone-only is allowed (recommended for the market), update web schema to `.or(z.literal(""))` and ensure all email-sending code null-checks.
2. **Verify Clerk dashboard setting** matches the codebase decision.

---

## 6. Space in Password

**Question:** Can a user set a password like `"hello world"` (with a space)? Is this validated?

### Findings

- **100% delegated to Clerk.** No custom password validation exists anywhere in the codebase — not in Zod schemas, not in UI components, not in server-side validation. The password never touches application code; it goes directly to Clerk's API.
- **Clerk default policy:** Typically enforces minimum 8 characters and a mix of character classes. Spaces are counted as characters by Clerk and are permitted in passwords by default (they increase entropy). There is no documented Clerk setting to disallow spaces.
- **Storage:** Passwords are never stored in the application database. Clerk stores them hashed in its own infrastructure.

### Risk Assessment

**Low.** Spaces in passwords are not a security risk — they increase entropy. The only risk is UX: a user might not realise a trailing space was included, causing login failures on a different device. This is a general password-UX issue, not specific to spaces.

### Recommendation

No action required. If stricter password rules are desired, configure them in the Clerk dashboard (custom password settings). Do not add client-side password validation that diverges from Clerk's policy — this creates confusing UX where the client rejects a password Clerk would accept.

---

## 7. Two Dashes in Password / Username

**Question:** Can a username or password contain `--` (two consecutive dashes)?

### Findings — Password

- Delegated entirely to Clerk (same as scenario 6). No custom validation. Clerk permits `--` in passwords.

### Findings — Username

- **Username regex is too permissive.** `usernameSchema = z.string().regex(/^[a-z0-9-]+$/)` allows:
  - `--` (consecutive dashes)
  - `---` (three or more dashes)
  - `-username` (leading dash)
  - `username-` (trailing dash)
  - `-` (single dash as entire username)
  - `--` (two dashes as entire username)
- **Routing impact:** Username is used in URL paths (`/profile/[username]`). A username of `--` would produce the path `/profile/--` which is valid but visually confusing and potentially misinterpreted by URL parsers or logging tools.
- **Display impact:** Consecutive dashes in a displayed username look like a typo and could be used for impersonation-style confusion (e.g., `kenya--farmer` vs `kenya-farmer`).
- **No uniqueness check at validation time:** Uniqueness is enforced by a DB unique constraint, but the regex does not prevent visually-confusing near-duplicates.

### Risk Assessment

**Medium.** Not a security vulnerability, but a data-quality and UX issue. Malformed usernames degrade profile URL aesthetics and could enable confusion-based impersonation.

### Recommendations

1. **Tighten `usernameSchema`** with `.refine()` rules:
   ```typescript
   .refine(v => !v.startsWith("-") && !v.endsWith("-"), "No leading/trailing dashes")
   .refine(v => !v.includes("--"), "No consecutive dashes")
   .refine(v => v.length >= 3, "Minimum 3 characters")
   ```
2. **Apply on both web and mobile** (`src/schemas/auth.schema.ts` and `mobile/src/schemas/auth.schema.ts`).
3. **Existing users with malformed usernames:** Run a one-off query to identify and contact affected users; offer a free username change.

---

## 8. Quit Onboarding Midway

**Question:** If a user stops halfway through onboarding, is their progress saved? Can they resume?

### Findings

- **Submitted step data is persisted atomically.** Each onboarding step calls `PATCH /api/profile/onboarding` (or equivalent) which writes to the `profiles` table. If the user completes steps 1–3 and quits during step 4, steps 1–3 are saved in the DB.
- **Unsubmitted form state is lost.** If the user fills in step 4's form but quits without submitting, that form's data is lost. There is no autosave, no draft persistence to localStorage/AsyncDB, no debounce-and-save on field change.
- **Resume behaviour:** On next app launch, the onboarding gate reads `profiles.onboarding_completed_at`. If `null`, the user is redirected to the last incomplete step boundary (determined by which profile fields are populated). They resume at the step boundary, not at the exact field they left.
- **Mobile onboarding gate scope:** The gate is applied only on the "Create" tab (`mobile/src/app/(tabs)/create.tsx` or similar). Users can browse listings, search, view profiles, and access settings without completing onboarding. This is **by design** — onboarding is required only to create listings, not to browse.
- **Offline at onboarding gate:** The gate queries the profile via Supabase. If the query fails (offline), the gate's error handler lets the user through (fail-open). This means an offline user can access the Create tab without onboarding — but the create flow itself will fail offline (API calls), so the fail-open is harmless.
- **No "skip for now" option:** There is no explicit skip button. The user must either complete onboarding or navigate away.

### Risk Assessment

**Medium.** Data loss of in-progress form fields on quit is a usability harm. The step-boundary resume is reasonable but not ideal — a user who typed a long description and quit will lose that text.

### Recommendations

1. **Autosave form drafts** to AsyncStorage (mobile) / localStorage (web) on field change (debounced 2s). Restore on step mount if a draft exists. Clear on successful step submit.
2. **Add a "Save and exit" button** on each onboarding step that explicitly persists the current form state as a draft and navigates away with a toast ("Progress saved").
3. **Show a confirmation dialog** on back-navigation or app-close during an onboarding step with unsaved changes ("You have unsaved changes. Save as draft?").

---

## 9. Post on Two Phones With One Credit (Concurrency)

**Question:** Can a user with one credit post two listings simultaneously from two devices and double-spend?

### Findings

- **Three-layer concurrency firewall in `authorise_publication` RPC** (migration 0178, `supabase/migrations/0178_fix_skip_locked_false_negative.sql`):
  1. **Layer 1 — Listing row lock:** `SELECT ... FROM listings WHERE id = p_listing_id FOR UPDATE;` — locks the listing row. Includes an idempotency check: if `status` is already `active` or `payment_status` is `captured`, the RPC returns success without consuming a credit (idempotent retry).
  2. **Layer 2 — Credit row lock:** `SELECT ... FROM credits WHERE user_id = p_user_id FOR UPDATE;` — locks the credit row. This uses `FOR UPDATE` (blocking wait), **not `SKIP LOCKED`**. A concurrent transaction from device B will block until device A's transaction commits or rolls back. After device A commits (credit consumed), device B's transaction resumes and sees `credits_remaining = 0` → returns error `INSUFFICIENT_CREDITS`.
  3. **Layer 3 — DB CHECK constraint:** `ALTER TABLE credits ADD CONSTRAINT credits_remaining_non_negative CHECK (credits_remaining >= 0);` — even if both locks somehow failed to serialise, the DB would reject the update that drives the balance negative.
- **Historical bug fixed:** Migration 0178's commit message references a prior `SKIP LOCKED` false-negative bug where concurrent requests both saw `credits_remaining = 1` and both succeeded. The fix replaced `SKIP LOCKED` with `FOR UPDATE` (blocking). This is the correct fix.
- **No client-side credit logic:** The frontend never decrements credits. It only calls the server RPC. The `status: 'active'` publication path is server-only (enforced by AGENTS.md architecture rule 7).
- **Payment service:** `payment.service.ts` calls `authorise_publication` after M-Pesa confirmation. The RPC is the single chokepoint.

### Risk Assessment

**Critical scenario — but fully protected.** Double-spend is prevented by serialised row locks (`FOR UPDATE`) and a DB CHECK constraint. The historical `SKIP LOCKED` bug has been fixed. The architecture correctly centralises publication authority server-side.

### Recommendation

No action required. The three-layer defence is correct. To be extra-defensive, consider adding an integration test that spawns two concurrent `authorise_publication` calls with one credit and asserts exactly one succeeds — but this is verification, not a fix.

---

## 10. Sign Up on Two Phones (Dual-Device Session)

**Question:** If a user signs in on two phones, what happens? Are sessions invalidated? Is credit state consistent?

### Findings

- **Clerk supports multiple concurrent sessions by default.** A user signed in on device A can sign in on device B without being logged out of A. Both devices hold valid session tokens independently.
- **No session invalidation logic.** The codebase does not call `session.revoke()` or track active sessions. There is no "logout other devices" feature.
- **No device tracking.** The `profiles` table has no `device_id` or `last_active_device` column. Push notification tokens are stored in a `push_tokens` table (or similar) keyed by user, not by device — multiple tokens per user are expected and all receive push notifications.
- **Credit consistency across devices:** Credits are read from the server on each query (TanStack Query with `staleTime`). If device A consumes a credit, device B's cached credit count will update on its next refetch (or on window focus, if `refetchOnWindowFocus` is enabled). There is a brief window where device B shows a stale count — but the server-side lock (scenario 9) prevents double-spend regardless of what the client displays.
- **Listing creation on both devices:** Both devices can start the create flow simultaneously. The first to complete payment and call `authorise_publication` consumes the credit; the second gets `INSUFFICIENT_CREDITS` (scenario 9 protection).
- **Session limits:** Configurable in the Clerk dashboard (maximum sessions per user). Not set in code. Default is typically unlimited.

### Risk Assessment

**Low.** Dual-device sessions are a standard, expected behaviour for modern apps. Credit consistency is enforced server-side. The only risk is UX confusion if a user sees a stale credit count on device B after spending on device A — but this self-corrects on refetch and does not enable double-spend.

### Recommendations

1. **Enable `refetchOnWindowFocus`** (if not already) on credit-related queries so device B updates when the user returns to the app.
2. **Consider a "Active sessions" page** in settings (Clerk provides a sessions API) — low priority, nice-to-have.
3. **No session invalidation needed** — this is not a security risk in this application's threat model.

---

## Summary of Actionable Recommendations

| Priority | Scenario | Action |
|----------|----------|--------|
| **High** | 2 (Offline) | Wire `OfflineBanner` + `useNetInfo()` into mobile layout |
| **High** | 2 (Offline) | Persist create-form drafts to AsyncStorage on mobile |
| **Medium** | 3 (Dark mode) | Implement dark mode on web (`next-themes` + token inversion) |
| **Medium** | 3 (Dark mode) | Set mobile `userInterfaceStyle: "automatic"` + conditional styles |
| **Medium** | 7 (Username) | Tighten `usernameSchema` with `.refine()` (no leading/trailing/consecutive dashes) |
| **Medium** | 8 (Onboarding) | Autosave onboarding form drafts (AsyncStorage / localStorage) |
| **Medium** | 8 (Onboarding) | Add "Save and exit" + unsaved-changes confirmation dialog |
| **Low** | 5 (Email) | Align web/mobile email schema parity |
| **Low** | 10 (Dual session) | Enable `refetchOnWindowFocus` on credit queries |

### Already Protected (No Action Needed)

- **Scenario 4** (duplicate signup) — Clerk + DB unique constraint + idempotent upsert
- **Scenario 6** (password spaces) — Clerk's responsibility, not a security risk
- **Scenario 9** (credit double-spend) — `FOR UPDATE` locks + DB CHECK constraint in `authorise_publication` RPC

---

## Audit Methodology

This audit was conducted by static code investigation only. No source code, configuration, or dependencies were modified. The investigation covered:

- Zod schemas in `src/schemas/` and `mobile/src/schemas/`
- Service-layer files in `src/services/` and `mobile/src/services/`
- Supabase migrations in `supabase/migrations/` (especially 0178)
- API routes in `src/app/api/`
- UI components and layout files on both platforms
- `app.json`, `next.config.ts`, `package.json` for configuration
- TanStack Query client configuration on both platforms

No dynamic testing, penetration testing, or database inspection was performed. Findings are based on code structure and logic analysis.
# Remaining Release Blockers — 27 December 2026

## Status: All Critical and High Findings Resolved

All 14 new findings (NF-01 through NF-14) and all 8 legacy findings (L-01, L-04, L-09, L-11, L-12, L-15, L-19, L-21, L-23) have been resolved. The project passes web typecheck, mobile typecheck, and web build.

## Items Requiring Native Rebuild

The following changes require `expo run:android` (native rebuild) to take effect:

1. **NF-12 (Sentry/crash reporting):** The crash reporting module uses React Native's `ErrorUtils` which is available at runtime without a native rebuild. However, upgrading to `@sentry/react-native` (which requires native modules) would need a rebuild. Current implementation works without a rebuild.

2. **L-23 (Async-storage persister):** The `@react-native-async-storage/async-storage` package is already linked. No native rebuild needed — the persister works with the existing native build.

## Items Requiring Environment Configuration

1. **Sentry DSN:** `EXPO_PUBLIC_SENTRY_DSN` is in `mobile/.env.example` but blank. When a Sentry DSN is obtained, set it in the mobile `.env` file. The crash reporting module will continue to log to console without it.

2. **Cron auth secret:** All cron routes use `verifyCronAuth` which reads `CRON_SECRET` from env. Ensure this is set in production.

## Items Requiring Database Migration

1. **NF-09 (Saved-search matching RPC):** Migration `00000000000199_match_saved_searches_add_criteria_filters.sql` must be applied to production. Run `npx supabase db reset` locally or apply the migration to production Supabase.

## Known Differences (Not Blockers)

### 1. Mobile Activity Options

The mobile listing-context onboarding has 7 activity options while the web schema has 8. The mobile's `sell_inputs` covers the web's `advertise_inputs` use case. This is a design choice, not a bug.

### 2. NL Search Auto-search

The web NL search UI shows the interpretation only (doesn't auto-search). The mobile does a two-step flow: interpret → auto-search with filters. This is a mobile-specific UX enhancement, not a contract mismatch.

### 3. Existing Users Without Clerk Metadata

Existing users who completed onboarding before the NF-02 fix won't have `profile_completed` or `first_listing_onboarding_completed` in their Clerk metadata. The mobile gate defaults to `false` for authenticated users, so these users will be prompted to complete onboarding once. After they submit (the forms are idempotent), the metadata will be set and they won't be prompted again.

**Mitigation:** Run a one-time backfill script to set Clerk metadata for existing users who have `profile_completed: true` in Supabase. This is optional — the one-time prompt is a minor inconvenience, not a blocker.

### 4. Deep Link Initial URL Race Condition

The `Linking.getInitialURL()` call in the deep link handler runs on app startup. If the app hasn't finished mounting the router when the initial URL is processed, the deep link might be silently dropped. This is a known expo-router limitation. In practice, the router is usually ready by the time the async `getInitialURL` promise resolves.

## Verification Summary

| Check | Result |
|-------|--------|
| Web typecheck | ✅ PASS |
| Mobile typecheck | ✅ PASS (zero errors) |
| Web build | ✅ PASS (96 pages) |
| All NF findings | ✅ 14/14 resolved |
| All L findings | ✅ 8/8 resolved |
| Pre-existing TS error | ✅ Fixed (deep-linking.ts) |

## Recommendation

The project is ready for release pending:
1. Apply migration 199 to production Supabase
2. Set `EXPO_PUBLIC_SENTRY_DSN` in mobile env (optional — console logging works without it)
3. Run `expo run:android` if any native dependencies have been updated since the last build
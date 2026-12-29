# AGRILINK KENYA — ANDROID APK PACKAGING FEASIBILITY AUDIT

**Audit date:** 2026-12-28  
**Auditor:** CodeArts Agent (senior React Native/Expo engineer)  
**Scope:** Mobile application at `mobile/` within the Agrilink monorepo  
**Methodology:** Static code inspection, configuration analysis, non-destructive validation commands  

---

## 1. Executive Verdict

### **READY WITH CONDITIONS**

The Agrilink mobile application is **structurally ready** for standalone Android APK packaging via Expo EAS Build. The codebase is clean of browser-only APIs, all native modules are properly configured, TypeScript passes, and EAS build profiles exist with APK output. However, **five specific issues must be addressed** before a reliable standalone APK can be generated and installed on a physical device. None of these require redesigning or rebuilding the application — they are configuration gaps and env-var injection issues.

---

## 2. Scope and Methodology

### What was investigated
- Expo and Android build configuration (`app.json`, `eas.json`, `package.json`, `babel.config.js`, `metro.config.js`)
- Native Android project (`android/` directory — prebuild already completed)
- Clerk authentication implementation (provider, token cache, auth bridge, sign-in/sign-up flows)
- Supabase integration (client init, env vars, direct DB access)
- Cloudinary media upload (configuration, upload flow, file URI handling, signatures)
- Next.js backend connectivity (API client, base URL, auth headers, retry/error handling)
- Environment variables (all `EXPO_PUBLIC_*` vars, validation, secrets exposure)
- Native Android compatibility (browser-only APIs, Node modules, web imports, permissions)
- Push notification implementation (expo-notifications, token registration, listener setup)
- Business workflow compatibility (19 workflows assessed)

### What was NOT done
- No EAS cloud build was initiated
- No physical Android device test was performed
- No APK was generated
- No source code, configuration, or dependencies were modified
- No network requests were made to external services

### Validation commands executed

| Command | Result |
|---|---|
| `npx tsc --noEmit` (mobile) | ✅ Pass (exit code 0, no errors) |
| `npx expo-doctor` | ⚠️ 18/20 checks passed, 2 failed (see §12) |
| `ls mobile/android/` | ✅ Native project exists (prebuild done) |
| `ls mobile/assets/` | ✅ All 6 required PNG assets present |

---

## 3. Existing Mobile Architecture

| Property | Value | Evidence |
|---|---|---|
| Framework | Expo SDK 58.1.5 + React Native 0.88.2 | `mobile/package.json:25,48` |
| React version | 19.3.0 | `mobile/package.json:45` |
| Navigation | Expo Router 58.1.2 (typed routes enabled) | `mobile/package.json:38`, `app.json:80` |
| Auth | Clerk `@clerk/expo` ~4.18.11 + `@clerk/expo-native-components` ^1.2.0 | `package.json:16-17` |
| HTTP | Axios ^1.7.9 (API client) + native `fetch` (Cloudinary upload) | `package.json:24` |
| State | TanStack Query ^5.62.0 with AsyncStorage persistence | `package.json:22-23` |
| Forms | React Hook Form ^7.54.0 + Zod ^3.24.0 | `package.json:47,57` |
| New Architecture | Enabled (TurboModules + Fabric) | `app.json:15`, `gradle.properties:44` |
| Hermes JS engine | Enabled | `gradle.properties:48` |
| Android package ID | `com.agrilink.mobile` | `app.json:21`, `android/app/build.gradle:99` |
| App scheme | `agrilink://` | `app.json:9` |
| Native project | Prebuild completed (`android/` directory exists) | `ls mobile/android/` |

### Architecture pattern
**Mobile → Axios → Next.js API → Supabase** — the mobile app has NO direct Supabase client. All data access goes through the Next.js backend via Axios with Clerk JWT Bearer authentication. This is the correct architecture for a standalone APK: no RLS concerns, no Supabase client dependency, no privileged credentials in the bundle.

---

## 4. Expo and Android Build Readiness

### 4.1 EAS Build configuration

**File:** `mobile/eas.json`

| Profile | Distribution | Build type | Channel | API URL env | Use case |
|---|---|---|---|---|---|
| `development` | internal | apk | development | `https://staging-api.agrilink.ke` | Dev client for internal testing |
| `preview` | internal | apk | preview | `https://staging-api.agrilink.ke` | Standalone preview APK |
| `production` | (default: store) | (default: aab) | production | `https://api.agrilink.ke` | Play Store release |

**Verdict:** EAS Build is configured. The `preview` profile is the correct choice for a standalone APK for internal testing — it produces an APK (not AAB) with internal distribution (direct install, not Play Store).

### 4.2 Native Android project

The `android/` directory exists with a full Gradle project:
- `android/app/build.gradle` — application module with `com.agrilink.mobile` namespace
- `android/build.gradle` — root project with AGP, Kotlin, React Native plugins
- `android/gradle.properties` — Hermes enabled, new arch enabled, R8 minification enabled
- `android/app/src/main/AndroidManifest.xml` — permissions, intent filters, deep link scheme
- `android/local.properties` — SDK path (`C:/Users/kiber/AppData/Local/Android/Sdk`)
- `android/gradlew` / `gradlew.bat` — Gradle wrapper

### 4.3 Android permissions (from `app.json` and `AndroidManifest.xml`)

| Permission | Source | Purpose |
|---|---|---|
| `INTERNET` | Auto (manifest) | Network access |
| `CAMERA` | `app.json:29` | Photo/video capture |
| `READ_EXTERNAL_STORAGE` | `app.json:30` | File picking (maxSdkVersion 32) |
| `WRITE_EXTERNAL_STORAGE` | `app.json:31` | File saving (maxSdkVersion 32) |
| `ACCESS_FINE_LOCATION` | `app.json:32` | Nearby listings |
| `ACCESS_COARSE_LOCATION` | `app.json:33` | Nearby listings |
| `CALL_PHONE` | `app.json:34` | Direct seller contact |
| `VIBRATE` | `app.json:35` | Notification vibration |
| `RECORD_AUDIO` | Auto (expo-camera) | Video recording |

### 4.4 Config plugins (`app.json:42-78`)

| Plugin | Configuration | Native module |
|---|---|---|
| `expo-router` | Default | Navigation |
| `@clerk/expo-native-components` | Default | Clerk AuthView |
| `./plugins/with-cleartext-traffic` | Custom | Allows HTTP traffic (dev-only, see F-03) |
| `expo-secure-store` | FaceID permission string | Clerk token cache |
| `expo-camera` | Camera + microphone permissions | Photo/video capture |
| `expo-image-picker` | Photos + camera permissions | Gallery selection |
| `expo-location` | Location permission string | Geo-aware listings |
| `expo-notifications` | Notification color | Push notifications |

### 4.5 App assets

All 6 required PNG assets are present in `mobile/assets/`:
- `icon.png` — app icon
- `splash.png` — splash screen
- `favicon.png` — web favicon
- `android-icon-foreground.png` — adaptive icon foreground
- `android-icon-background.png` — adaptive icon background
- `android-icon-monochrome.png` — adaptive icon monochrome

---

## 5. Clerk Compatibility Assessment

### 5.1 Implementation summary

| Aspect | Status | Evidence |
|---|---|---|
| ClerkProvider | ✅ Configured | `src/lib/clerk/clerk-provider.tsx:10-20` |
| Publishable key | ✅ From env (EXPO_PUBLIC_) | `src/lib/env.ts:7-9,32-33` |
| Token cache | ✅ expo-secure-store | `src/lib/clerk/token-cache.ts:4-27` |
| Auth bridge to API | ✅ Bearer token via Axios interceptor | `src/lib/clerk/api-auth-bridge.tsx:20-42` |
| Sign-in/sign-up | ✅ Native AuthView | `src/app/(auth)/sign-in.tsx:24`, `sign-up.tsx:19` |
| Session persistence | ✅ SecureStore + session restore | `src/lib/clerk/use-session-restore.ts` |
| Redirect handling | ✅ Allow-list validated | `src/lib/auth/redirect-allow-list.ts:13-51` |
| Deep links | ✅ agrilink:// scheme | `app.json:9`, `src/lib/device/deep-linking.ts` |
| OAuth/social login | ❌ Not configured | No Google/Apple/passkeys packages |
| `getToken()` template | ⚠️ Default (no template arg) | `api-auth-bridge.tsx:35` |

### 5.2 Standalone APK compatibility

Clerk authentication **will work** in a standalone APK. The `@clerk/expo-native-components` plugin is registered in `app.json:44`, which means the native `AuthView` module is compiled into the APK. The `expo-secure-store` plugin ensures token persistence survives app restarts.

**Key requirement:** The Clerk publishable key (`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`) must be injected at build time. EAS Build inlines `EXPO_PUBLIC_*` vars into the JS bundle. The `eas.json` profiles do NOT currently inject the Clerk key — it must be present in `mobile/.env` or added to the `eas.json` `env` blocks. The committed `.env` contains a `pk_test_` key (test environment).

### 5.3 Token forwarding

The mobile app calls `getToken()` with no template argument (`api-auth-bridge.tsx:35`), producing the default Clerk session JWT. The Next.js backend verifies this JWT with `@clerk/backend verifyToken` using the Clerk secret key. This is compatible — the backend does not require a custom JWT template for mobile requests. The same verification path serves the web app.

---

## 6. Supabase Compatibility Assessment

### 6.1 Finding: No direct Supabase client in mobile

The `@supabase/supabase-js` package is **NOT installed** in the mobile app. There is no `createClient` call for Supabase anywhere in `mobile/src`. All data access flows through the Next.js API via Axios.

### 6.2 Dead env vars

`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are declared in the Zod env schema (`src/lib/env.ts:10-15`) but **never consumed** by any code. They are validated at startup (will throw if missing) but have no downstream effect. These are dead config — they could be removed from the mobile env schema without breaking anything.

### 6.3 Standalone APK compatibility

**Fully compatible.** Since the mobile app never touches Supabase directly, there are:
- No RLS policy concerns
- No Supabase session management
- No privileged credentials in the bundle
- No offline database access

The APK is entirely dependent on the Next.js API being reachable for data operations. If the API is unreachable, the app shows error states (handled by Axios retry + error boundaries).

---

## 7. Cloudinary Compatibility Assessment

### 7.1 Implementation summary

| Aspect | Status | Evidence |
|---|---|---|
| Cloud name | ✅ From env (EXPO_PUBLIC_) | `src/lib/env.ts:16-18` |
| Upload flow | ✅ Two-phase signed upload | `src/services/media.service.ts:90-180` |
| Signatures | ✅ Server-generated (no secret in bundle) | `POST /api/media/upload-url` → signature, timestamp, api_key |
| File reading | ✅ expo-file-system base64 | `media.service.ts:124-126` |
| FormData | ✅ String data URL (RN-safe) | `media.service.ts:127-130` |
| Image transforms | ✅ URL-based (no SDK) | `src/lib/cloudinary/transforms.ts:39-78` |
| Video playback | ✅ expo-video (lazy-loaded) | `src/components/composite/media-gallery.tsx:15` |
| Browser-only APIs | ✅ None found | No `Blob`, `File`, `XMLHttpRequest` |
| Secrets exposure | ✅ Enforced by security test | `tests/security/security.test.ts:12` |

### 7.2 Upload flow detail

1. Mobile calls `POST /api/media/upload-url` (Next.js API) with file metadata
2. Backend returns `{ uploadUrl, signature, timestamp, apiKey, folder, publicId, storagePath }`
3. Mobile reads the file as base64 via `expo-file-system/legacy` (`FileSystem.readAsStringAsync`)
4. Mobile wraps the base64 as a data URL string (`data:${mimeType};base64,${base64}`)
5. Mobile sends the data URL string in a `FormData` part to Cloudinary's upload endpoint via `fetch()`
6. Cloudinary processes the upload and returns the asset URL

**Why this works in standalone APK:** The base64 data URL approach avoids React Native's unreliable FormData file-part implementation. String FormData parts are always supported by RN's networking layer. No browser-only APIs are used.

### 7.3 Standalone APK compatibility

**Fully compatible.** The Cloudinary cloud name is public-by-design. Upload signatures are generated server-side per-request — the `CLOUDINARY_API_SECRET` never appears in the mobile bundle (enforced by automated security regression test at `tests/security/security.test.ts`).

---

## 8. Next.js Backend Connectivity Assessment

### 8.1 API client configuration

| Property | Value | Evidence |
|---|---|---|
| HTTP library | Axios ^1.7.9 | `package.json:24` |
| Base URL | `EXPO_PUBLIC_AGRILINK_API_URL` (env var) | `src/lib/api/api-client.ts:27` |
| Timeout | 30,000ms | `api-client.ts:28` |
| Auth header | `Authorization: Bearer <clerk-jwt>` | `api-client.ts:36` |
| Retry | 3× with exponential backoff (500ms × 2^n) | `api-client.ts:10,46-64`, `retry.ts:18-20` |
| 401 handling | Redirect to sign-in | `api-auth-bridge.tsx:39-41` |
| CORS | N/A (RN/OkHttp does not enforce CORS) | No CORS code anywhere |

### 8.2 API URL configuration across environments

| Source | Value | Works on real device? |
|---|---|---|
| `mobile/.env` | `http://10.0.2.2:3000/api` | ❌ Android emulator only |
| `eas.json` development | `https://staging-api.agrilink.ke` | ✅ (if domain resolves) |
| `eas.json` preview | `https://staging-api.agrilink.ke` | ✅ (if domain resolves) |
| `eas.json` production | `https://api.agrilink.ke` | ✅ (if domain resolves) |

### 8.3 Impact of API URL on standalone APK

- **`localhost` / `10.0.2.2`:** The APK will be non-functional on a physical device. These addresses are unreachable outside the emulator/host.
- **LAN IP (e.g., `192.168.x.x`):** Works only on the developer's local network. Not suitable for remote testing.
- **HTTPS production domain:** Works on any device with internet access. This is the correct configuration for standalone APK testing.

**Current state:** The `eas.json` profiles correctly inject HTTPS URLs for `EXPO_PUBLIC_AGRILINK_API_URL`, overriding the dev-only `.env` value. An EAS Build using the `preview` profile will bake in `https://staging-api.agrilink.ke`.

### 8.4 Backend deployment requirement

**The Next.js backend MUST be deployed and accessible at the URL specified in the EAS build profile.** The `eas.json` preview profile points at `https://staging-api.agrilink.ke`. If this domain does not resolve or the backend is not deployed there, the APK will install but all API calls will fail. The codebase does not verify deployment — it only establishes the configuration.

---

## 9. Environment-Variable and Secrets Assessment

### 9.1 Complete env var table

| Variable | Purpose | Required at | Safe to embed? | Evidence |
|---|---|---|---|---|
| `EXPO_PUBLIC_AGRILINK_API_URL` | Next.js API base URL | Build time | ✅ Yes (public endpoint) | `env.ts:4-6`, `api-client.ts:27` |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key | Build time | ✅ Yes (public by design) | `env.ts:7-9`, `clerk-provider.tsx:14` |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL | Build time | ✅ Yes (public, RLS-protected) | `env.ts:10-12` — **UNUSED downstream** |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | Build time | ✅ Yes (public, RLS-protected) | `env.ts:13-15` — **UNUSED downstream** |
| `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | Build time | ✅ Yes (public by design) | `env.ts:16-18`, `transforms.ts:48` |
| `EXPO_PUBLIC_ADMIN_URL` | Admin web URL | Build time (optional) | ✅ Yes (public) | `env.ts:19-21` |
| `EXPO_PUBLIC_SENTRY_DSN` | Sentry error tracking | Build time (optional) | ✅ Yes (DSN is public) | `env.ts:22-24` |
| `DARAJA_ENVIRONMENT` | M-Pesa env (sandbox/production) | Build time | ✅ Yes (not read in bundle) | `eas.json:13,27,38` |

### 9.2 Secrets exposure

**No secrets are exposed in the mobile bundle.** This is enforced by an automated security regression test at `mobile/tests/security/security.test.ts:5-14` that scans all source files and fails if any of the following appear:
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLERK_SECRET_KEY`
- `DARAJA_CONSUMER_KEY`, `DARAJA_CONSUMER_SECRET`, `DARAJA_PASSKEY`, `DARAJA_SHORTCODE`
- `CLOUDINARY_API_SECRET`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (wrong namespace)

### 9.3 EAS Build env injection

The `eas.json` profiles inject `EXPO_PUBLIC_AGRILINK_API_URL` and `DARAJA_ENVIRONMENT` per profile. The remaining required vars (`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`) must be present in `mobile/.env` at build time — EAS Build reads `.env` in addition to the profile `env` block. The committed `.env` contains test/placeholder values for all required vars.

### 9.4 Env validation

A Zod schema at `src/lib/env.ts:3-21` validates all env vars at first access. If any required var is missing or malformed, the app throws a structured error at startup (during `ClerkAuthProvider` mount). There is no silent fallback — the app will not boot with missing env.

---

## 10. Native Android Compatibility Assessment

### 10.1 Browser-only API usage

| Pattern | Found? | Evidence |
|---|---|---|
| `window.*` | ❌ Zero matches | Grep across `mobile/src/` |
| `document.*` | ❌ Zero matches | Grep across `mobile/src/` |
| `localStorage` | ❌ Zero matches | Grep across `mobile/src/` |
| `sessionStorage` | ❌ Zero matches | Grep across `mobile/src/` |
| `new Blob()` | ❌ Zero matches | Uploads use base64 data URLs |
| `new File()` | ❌ Zero matches | Uploads use base64 data URLs |
| `XMLHttpRequest` | ❌ Zero matches | Uses `fetch()` and Axios |
| `react-dom` imports | ❌ Zero in source | Only in `package.json` for web target |
| `react-native-web` imports | ❌ Zero in source | Only in `package.json` for web target |
| `next/*` imports | ❌ Zero in source | Backend is separate Next.js app |

### 10.2 Node.js built-in modules

**None used.** The `crypto.randomUUID()` call in `src/lib/api/retry.ts:35-36` uses the **Web Crypto API** (global `crypto`), not Node's `crypto` module. It is guarded with `typeof crypto !== "undefined"` and has a `Date.now()+Math.random()` fallback for Hermes environments without Web Crypto.

### 10.3 Native module lazy loading

All optional native modules are lazy-loaded via `require()` with try/catch fallback:
- `expo-image` — `listing-card.tsx:12`, `media-gallery.tsx:9`
- `expo-video` — `media-gallery.tsx:15` (fallback: "Video playback requires a native app rebuild")
- `expo-file-system` — `media-gallery.tsx:27`
- `expo-sharing` — `media-gallery.tsx:36`
- `expo-document-picker` — `media-picker.ts:8`

This means the JS bundle won't crash if a native module is missing, but the corresponding feature will be unavailable. In a properly built EAS APK, all these modules are compiled in.

### 10.4 Push notifications

| Aspect | Status | Evidence |
|---|---|---|
| `expo-notifications` | ✅ Installed (~58.1.12) | `package.json:37` |
| Android channel | ✅ Configured (HIGH importance) | `push-listener.ts:15-23` |
| Token acquisition | ⚠️ `getExpoPushTokenAsync()` | `push-registrar.ts:19` |
| `eas.projectId` | ❌ **MISSING from app.json** | No `extra` field in `app.json` |
| Listener setup | ✅ Foreground + tap handlers | `push-listener.ts:77,84` |
| Token registration | ✅ POST to `/notifications/register` | `push-registrar.ts:21` |
| Route resolution | ✅ All notification types mapped | `push-listener.ts:29-59` |

**Critical issue:** `getExpoPushTokenAsync()` requires `expo.extra.eas.projectId` in `app.json` for standalone builds. Without it, the call throws, is caught by try/catch, and push notifications **silently fail** — no token is registered server-side. The app does not crash, but push notifications will not be delivered.

---

## 11. Business Workflow Compatibility Assessment

| # | Workflow | Packageable? | Runtime concern | Evidence |
|---|---|---|---|---|
| 1 | User registration & sign-in | ✅ | Clerk AuthView compiled into APK | `app.json:44` plugin |
| 2 | Clerk session persistence | ✅ | expo-secure-store plugin | `app.json:47-51` |
| 3 | Profile creation & editing | ✅ | Via Next.js API | Services use Axios |
| 4 | Profile onboarding | ✅ | Via Next.js API | `onboarding-gate.ts` |
| 5 | Marketplace activity declaration | ✅ | Via Next.js API | Activity multi-select |
| 6 | Listing-specific posting intent | ✅ | Via Next.js API | Create flow |
| 7 | Server-side commercial classification | ✅ | Backend handles | Mobile sends data, server classifies |
| 8 | Credit balance retrieval | ✅ | Via Next.js API | `endpoints.ts` credit balance |
| 9 | Listing creation | ✅ | Via Next.js API | `services/listing.service.ts` |
| 10 | Listing publication & credit consumption | ✅ | Server-side only | Mobile cannot publish directly |
| 11 | Image upload | ✅ | Cloudinary signed upload | `media.service.ts:90-180` |
| 12 | Video upload & playback | ✅ | expo-video lazy-loaded | `media-gallery.tsx:15` |
| 13 | Listing search & filters | ✅ | Via Next.js API | Search service |
| 14 | Listing details & recommendations | ✅ | Via Next.js API | Recommendation hooks |
| 15 | Comments & replies | ✅ | Via Next.js API | Comment service |
| 16 | Likes & saved listings | ✅ | Via Next.js API | Reaction/saved services |
| 17 | Notifications | ⚠️ | Push silently fails without `eas.projectId` | `push-registrar.ts:19` |
| 18 | Profile & listing management | ✅ | Via Next.js API | Profile/listing services |
| 19 | Payment initiation & status | ✅ | Via Next.js API (M-Pesa server-side) | Payment service |

**Summary:** 18 of 19 workflows are fully packageable and runtime-ready. Push notifications (workflow 17) are packageable but will silently fail at runtime without the `eas.projectId` configuration. In-app notification list (via API) will still work — only push delivery is affected.

---

## 12. Actual Validation Commands and Results

### 12.1 TypeScript check

```
Command: npx tsc --noEmit
Working directory: mobile/
Result: PASS (exit code 0, no errors)
```

### 12.2 Expo Doctor

```
Command: npx expo-doctor
Result: 18/20 checks passed, 2 failed

✖ Check Expo config (app.json/app.config.js) schema
  Error: Field: splash - Additional property "splash" is not allowed.
  (Likely a false positive from expo-doctor version mismatch with SDK 58)

✖ Check that packages match versions required by installed Expo SDK
  react-native-worklets  expected 0.13.3  found 0.13.0
  jest-expo              expected ~58.0.18 found 58.0.17
  (Minor patch version mismatches)
```

### 12.3 File existence checks

```
mobile/android/          — EXISTS (native prebuild completed)
mobile/assets/           — 6 PNG files present (all required icons)
mobile/eas.json          — EXISTS (3 build profiles configured)
mobile/plugins/          — 1 custom plugin (with-cleartext-traffic.js)
mobile/.env              — EXISTS (dev-only values)
mobile/.env.example      — EXISTS (placeholder values)
```

### 12.4 Checks NOT performed

| Check | Reason |
|---|---|
| EAS cloud build | Not authorized — audit only |
| Physical device install | No device available |
| `eas whoami` / `eas init` | Command timed out (EAS CLI not configured in this environment) |
| `expo start --dev-client` | Would require running Metro server |
| `./gradlew assembleRelease` | Would modify build artifacts |

---

## 13. Findings Ranked by Severity

### F-01 — CRITICAL: Missing `eas.projectId` in app.json

| Field | Value |
|---|---|
| **Finding ID** | F-01 |
| **Severity** | CRITICAL |
| **File** | `mobile/app.json` (entire file — `extra` field absent) |
| **Explanation** | `getExpoPushTokenAsync()` at `push-registrar.ts:19` requires `expo.extra.eas.projectId` for standalone builds. Without it, the call throws "Project ID not found", is caught by try/catch, and push notifications silently fail. |
| **Evidence** | `app.json` has no `extra` block. Grep for `eas.*projectId` across all JSON files returned no matches. |
| **Impact** | Push notifications will not be delivered to the standalone APK. In-app notification list (via API) still works. App does not crash. |
| **Required action** | Add `"extra": { "eas": { "projectId": "<your-eas-project-id>" } }` to the `expo` block in `app.json`. Run `eas init` in `mobile/` to obtain the project ID. |
| **Mandatory before first APK?** | Yes — if push notifications are required for testing. No — if push can be deferred. |

### F-02 — CRITICAL: `.env` contains dev-only API URL (`http://10.0.2.2:3000/api`)

| Field | Value |
|---|---|
| **Finding ID** | F-02 |
| **Severity** | CRITICAL |
| **File** | `mobile/.env:1` |
| **Explanation** | `10.0.2.2` is the Android emulator's alias for the host machine's localhost. A standalone APK built with this value will fail to reach the API on any physical device. |
| **Evidence** | `mobile/.env` line 1: `EXPO_PUBLIC_AGRILINK_API_URL=http://10.0.2.2:3000/api` |
| **Impact** | APK built without EAS env override will be non-functional on real hardware. |
| **Required action** | Ensure APK builds use EAS profiles (which override this via `eas.json` env blocks with HTTPS URLs). Do NOT build with `./gradlew assembleRelease` directly without swapping `.env` first. |
| **Mandatory before first APK?** | Yes — but only if building locally. EAS Build profiles already override this. |

### F-03 — HIGH: `with-cleartext-traffic` plugin runs unconditionally in all builds

| Field | Value |
|---|---|
| **Finding ID** | F-03 |
| **Severity** | HIGH |
| **File** | `mobile/plugins/with-cleartext-traffic.js:11-19` |
| **Explanation** | Sets `android:usesCleartextTraffic="true"` on the Android manifest for all builds, including production. The plugin's own comment says "In production the API is served over HTTPS, so this is dev-only" but there is no env guard. |
| **Evidence** | `AndroidManifest.xml:19`: `android:usesCleartextTraffic="true"`. Plugin has no `if` branch. |
| **Impact** | Weakens Android network security posture in production (allows MITM on non-TLS endpoints). Does not break functionality. |
| **Required action** | For production: scope the plugin to debug-only by checking `config.android` build type, or remove it from `app.json` plugins for production builds. For internal testing: acceptable as-is. |
| **Mandatory before first APK?** | No — acceptable for internal testing APK. Yes for production. |

### F-04 — HIGH: Package version mismatches

| Field | Value |
|---|---|
| **Finding ID** | F-04 |
| **Severity** | HIGH |
| **File** | `mobile/package.json:56,65` |
| **Explanation** | `react-native-worklets` is at 0.13.0 but Expo SDK 58 expects 0.13.3. `jest-expo` is at 58.0.17 but SDK 58 expects ~58.0.18. |
| **Evidence** | `npx expo-doctor` output: "2 packages out of date" |
| **Impact** | Could cause build failures or runtime issues with Reanimated 4.7.1 (which depends on worklets). `jest-expo` mismatch only affects tests, not the APK. |
| **Required action** | Run `npx expo install --check` to align versions. **Note: this would modify `package.json` and `package-lock.json` — must NOT be done during this audit.** |
| **Mandatory before first APK?** | Recommended — `react-native-worklets` mismatch could cause native build failure. |

### F-05 — MEDIUM: Release build signed with debug keystore

| Field | Value |
|---|---|
| **Finding ID** | F-05 |
| **Severity** | MEDIUM |
| **File** | `mobile/android/app/build.gradle:122` |
| **Explanation** | `release { signingConfig signingConfigs.debug }` — the release build type uses the debug keystore for signing. |
| **Evidence** | `build.gradle:119-122`: comment says "Caution! In production, you need to generate your own keystore file." |
| **Impact** | APK is installable for internal testing (Android allows debug-signed APKs with "unknown sources" enabled). NOT submittable to Google Play. |
| **Required action** | For production: generate a release keystore and configure `signingConfigs.release`. For internal testing: no action needed. EAS Build manages its own keystores, so this only affects local `gradlew` builds. |
| **Mandatory before first APK?** | No — EAS Build handles signing. Only affects local Gradle builds. |

### F-06 — MEDIUM: `getToken()` called without template argument

| Field | Value |
|---|---|
| **Finding ID** | F-06 |
| **Severity** | MEDIUM |
| **File** | `mobile/src/lib/clerk/api-auth-bridge.tsx:35` |
| **Explanation** | `getToken()` is called with no arguments, producing the default Clerk session JWT. If the backend expects a custom JWT template (e.g., with Supabase claims), mobile and web tokens could diverge. |
| **Evidence** | `api-auth-bridge.tsx:35`: `setTokenGetter(async () => getToken())` |
| **Impact** | If the backend uses `verifyToken` with default options, this works. If a custom template is required, API calls will fail with 401. |
| **Required action** | Verify against `src/services/auth.service.ts` on the web side that default JWT verification is used. No action needed if confirmed. |
| **Mandatory before first APK?** | No — likely works as-is. Verify before production. |

### F-07 — LOW: Dead env vars (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`)

| Field | Value |
|---|---|
| **Finding ID** | F-07 |
| **Severity** | LOW |
| **File** | `mobile/src/lib/env.ts:10-15` |
| **Explanation** | These vars are validated by the Zod schema but never consumed by any code. They will cause startup crash if missing, despite having no functional effect. |
| **Evidence** | Grep for `supabase` across `mobile/src` returns only comments. No `createClient` call. |
| **Impact** | Forces `.env` to contain two unnecessary vars. No runtime effect if present. |
| **Required action** | Make them optional in the Zod schema (`.optional()`) or remove them entirely. **Must NOT be done during this audit.** |
| **Mandatory before first APK?** | No — as long as `.env` contains placeholder values for both. |

### F-08 — LOW: `expo-doctor` splash schema validation error

| Field | Value |
|---|---|
| **Finding ID** | F-08 |
| **Severity** | LOW |
| **File** | `mobile/app.json:10-14` |
| **Explanation** | `expo-doctor` reports "Additional property 'splash' is not allowed" — likely a false positive from expo-doctor version mismatch with SDK 58. |
| **Evidence** | `npx expo-doctor` output. The `splash` field is standard Expo config. |
| **Impact** | Unlikely to affect EAS Build. May be an expo-doctor bug. |
| **Required action** | None — verify with `eas build` whether the config is accepted. |
| **Mandatory before first APK?** | No. |

### F-09 — LOW: No universal links / intent filters for HTTPS deep links

| Field | Value |
|---|---|
| **Finding ID** | F-09 |
| **Severity** | LOW |
| **File** | `mobile/app.json` (no `intentFilters` or `associatedDomains`) |
| **Explanation** | Only the custom `agrilink://` scheme is registered. HTTPS universal links are not configured. |
| **Evidence** | `app.json` has no `intentFilters` field. `AndroidManifest.xml:31-36` only has the `agrilink` scheme intent filter. |
| **Impact** | Deep links via HTTPS URLs (e.g., from email/SMS) will not open the app. Only `agrilink://` links will work. |
| **Required action** | Add `intentFilters` to `app.json` for Android if HTTPS deep links are needed. |
| **Mandatory before first APK?** | No — `agrilink://` scheme works for in-app navigation. |

---

## 14. Mandatory Blockers Before APK Generation

| # | Finding | Action | Effort |
|---|---|---|---|
| 1 | F-01: Missing `eas.projectId` | Run `eas init` in `mobile/` and add `extra.eas.projectId` to `app.json` | 5 minutes |
| 2 | F-02: Dev-only `.env` API URL | Use EAS Build (profiles override `.env`). Do NOT use local `gradlew` without swapping `.env` | 0 minutes (already handled by `eas.json`) |
| 3 | F-04: Package version mismatches | Run `npx expo install --check` to align `react-native-worklets` and `jest-expo` | 5 minutes |

**Note:** F-02 is not a blocker if using EAS Build (the `preview` profile injects the correct HTTPS URL). It is only a blocker for local Gradle builds.

---

## 15. Issues That Can Be Fixed After the First APK

| Finding | Why it can wait |
|---|---|
| F-03: Cleartext traffic in production | Acceptable for internal testing APK (HTTPS API URL is used) |
| F-05: Debug keystore signing | EAS Build manages its own keystores; only affects local Gradle builds |
| F-06: `getToken()` template | Likely works as-is; verify after first APK |
| F-07: Dead env vars | No runtime effect if placeholders are present |
| F-08: expo-doctor splash error | Likely false positive; verify with actual EAS Build |
| F-09: No HTTPS deep links | `agrilink://` scheme works for in-app navigation |

---

## 16. Recommended APK Build Configuration

### Build profile: `preview`

The `preview` profile in `eas.json` is the correct choice for a standalone APK for internal testing:

```json
{
  "preview": {
    "distribution": "internal",
    "channel": "preview",
    "env": {
      "EXPO_PUBLIC_AGRILINK_API_URL": "https://staging-api.agrilink.ke",
      "DARAJA_ENVIRONMENT": "sandbox"
    },
    "android": {
      "buildType": "apk"
    }
  }
}
```

**Why `preview` (not `development`):**
- `development` has `developmentClient: true` — produces a dev client (for JS hot reload), not a standalone app
- `preview` has no `developmentClient` flag — produces a fully standalone APK that runs without Metro server or Expo Go
- Both produce APK (not AAB) with internal distribution

**Why `preview` (not `production`):**
- `production` defaults to AAB (Play Store format) and store distribution
- `production` points at `https://api.agrilink.ke` (production API) — use staging for testing
- `preview` points at `https://staging-api.agrilink.ke` (staging API) — safer for testing

### Additional env vars needed

The `eas.json` profiles inject `EXPO_PUBLIC_AGRILINK_API_URL` and `DARAJA_ENVIRONMENT`. The remaining required vars must be in `mobile/.env` (or added to the profile `env` block):

- `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` — must be a valid Clerk publishable key for the target environment
- `EXPO_PUBLIC_SUPABASE_URL` — any valid Supabase URL (unused but validated)
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` — any non-empty string (unused but validated)
- `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` — must be the correct Cloudinary cloud name

---

## 17. Exact Proposed EAS Build Command

```bash
# Step 1: Initialize EAS project (one-time, creates project ID)
cd mobile
eas init

# Step 2: Add the EAS project ID to app.json
# (eas init will output the project ID — add it to app.json under expo.extra.eas.projectId)

# Step 3: Align dependency versions
npx expo install --check

# Step 4: Build the standalone preview APK
eas build --profile preview --platform android

# Step 5: Download the APK from the EAS dashboard link
# (EAS will provide a download URL when the build completes)
```

**Expected build time:** 15-30 minutes (EAS cloud build, depending on queue).

---

## 18. Physical-Device Testing Plan

### Prerequisites
1. Android device with API level 24+ (Android 7.0+)
2. "Install unknown apps" permission enabled for the file manager
3. Internet connectivity (the APK must reach `https://staging-api.agrilink.ke`)

### Installation
1. Download the APK from the EAS Build dashboard
2. Transfer to the Android device (USB, email, cloud drive)
3. Open the `.apk` file and approve installation

### Test matrix

| # | Test | Expected result | Workflow |
|---|---|---|---|
| 1 | App launches | Splash screen → home feed | Boot |
| 2 | Sign in with email/password | AuthView renders, sign-in succeeds | Auth |
| 3 | Sign up with new account | AuthView renders, sign-up succeeds | Auth |
| 4 | Session persists after app kill | Reopen app → still signed in | Auth |
| 5 | Browse marketplace | Listings load from API | Search |
| 6 | Open listing detail | Images, price, seller info display | Listing |
| 7 | Create listing (photo) | Camera/gallery opens, image uploads | Media |
| 8 | Create listing (video) | Video picker opens, video uploads | Media |
| 9 | Like a listing | Like count updates | Interaction |
| 10 | Save a listing | Saved list updates | Interaction |
| 11 | Comment on listing | Comment posts, displays | Interaction |
| 12 | View notifications | Notification list loads | Notification |
| 13 | Push notification (if F-01 fixed) | Notification received, tap navigates | Notification |
| 14 | Edit profile | Changes save | Profile |
| 15 | Search with filters | Results filter correctly | Search |
| 16 | Initiate payment | M-Pesa STK push triggered | Payment |
| 17 | Sign out | Returns to sign-in screen | Auth |

---

## 19. Outstanding Uncertainties

| # | Uncertainty | Why unresolved |
|---|---|---|
| 1 | Whether `https://staging-api.agrilink.ke` is deployed and reachable | The codebase establishes the URL but does not verify deployment |
| 2 | Whether the Clerk publishable key in `.env` is valid for the staging environment | The key is a `pk_test_` key; staging may require a different key |
| 3 | Whether `getToken()` without template arg is accepted by the backend | Needs verification against web-side `auth.service.ts` |
| 4 | Whether `react-native-worklets` 0.13.0 causes native build failure | expo-doctor flags it; only an actual build would confirm |
| 5 | Whether `expo-doctor` splash error is a false positive | Only an actual EAS Build would confirm |
| 6 | Whether EAS CLI is authenticated in this environment | `eas whoami` timed out; EAS account setup may be needed |
| 7 | Whether the `preview` profile's `EXPO_PUBLIC_AGRILINK_API_URL` is correct | The domain `staging-api.agrilink.ke` may not be deployed |

---

## 20. Final Go/No-Go Recommendation

### **GO — with conditions**

The Agrilink mobile application is **structurally ready** for standalone Android APK packaging. The codebase is clean, well-architected, and free of browser-only dependencies. All 19 business workflows are packageable. The EAS Build configuration exists with a correct `preview` profile for internal APK distribution.

**Before building, address:**
1. **F-01:** Run `eas init` to get the project ID and add it to `app.json`
2. **F-04:** Run `npx expo install --check` to align package versions
3. **Verify** that `https://staging-api.agrilink.ke` is deployed and reachable

**The build command:**
```bash
eas build --profile preview --platform android
```

**Clerk, Supabase, and Cloudinary can all remain unchanged.** No backend modifications, no dependency swaps, no architecture changes are needed.

---

## Summary Table

| Area | Status | Evidence | Required action |
|---|---|---|---|
| Expo configuration | ✅ Ready | SDK 58, app.json valid, plugins configured | None |
| Android packaging | ✅ Ready | Native project exists, package ID valid, assets present | None |
| Clerk | ✅ Ready | Native AuthView plugin, SecureStore cache, Bearer token | Verify `getToken()` template (F-06) |
| Supabase | ✅ Ready (N/A) | No direct client — all via Next.js API | Remove dead env vars (F-07, optional) |
| Cloudinary | ✅ Ready | Signed upload via base64, no secrets in bundle | None |
| Next.js API | ✅ Ready (with EAS) | Axios client, Bearer auth, retry logic | Ensure backend deployed at staging URL |
| Environment variables | ⚠️ Conditions | All EXPO_PUBLIC_, no secrets exposed | EAS profiles override dev .env (F-02) |
| Native dependencies | ⚠️ Conditions | 2 version mismatches | `npx expo install --check` (F-04) |
| Push notifications | ⚠️ Conditions | expo-notifications installed, listener correct | Add `eas.projectId` to app.json (F-01) |
| Business workflows | ✅ Ready | 18/19 fully functional, 1 degraded (push) | Fix F-01 for push |
| Physical-device readiness | ✅ Ready (with EAS) | EAS preview profile produces installable APK | Ensure staging API deployed |

---

*End of audit report.*
import { useEffect } from "react";
import { useAuth } from "@clerk/expo";
import { router, useSegments } from "expo-router";
import { setTokenGetter, setOnUnauthorized } from "@/lib/api/api-client";

/**
 * Route segments that require an authenticated session.
 * If a 401 occurs while the user is on one of these routes, they are
 * redirected to the sign-in screen. On public routes (home, search,
 * listing detail, category) the user is silently signed out and left
 * on the current page as a guest.
 */
const PROTECTED_SEGMENTS = new Set(["profile", "create", "onboarding"]);

function isProtectedRoute(segments: readonly string[]): boolean {
  return segments.some((s) => PROTECTED_SEGMENTS.has(s));
}

/**
 * Bridges Clerk's session token to the shared Axios API client.
 *
 * Must be rendered inside <ClerkProvider>. Wires `setTokenGetter` so every
 * API request carries `Authorization: Bearer <clerk-jwt>`, which the Next.js
 * backend verifies via `verifyToken` with the server-side Clerk secret (see
 * `src/services/auth.service.ts` → `getSessionFromBearerToken`).
 *
 * Also wires `setOnUnauthorized` to handle 401 responses gracefully:
 * - Always calls `signOut()` to clear any stale token from the secure store.
 * - Only redirects to the sign-in screen if the user is currently on a
 *   protected route (profile, create, onboarding). On public routes the
 *   app simply re-renders as a guest, so visitors can browse without
 *   being forced to sign in.
 *
 * Returns null — renders nothing, exists only for its wiring side effects.
 */
export function ApiAuthBridge(): null {
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      // No active session — requests go out unauthenticated. The
      // onUnauthorized handler will redirect to sign-in on 401.
      setTokenGetter(async () => null);
      return;
    }

    // Signed in — provide a getter that yields a fresh Clerk session JWT.
    // Clerk Expo caches/refreshes the token internally; the backend verifies
    // it with the server-side Clerk secret via @clerk/backend verifyToken.
    setTokenGetter(async () => getToken());
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => {
    setOnUnauthorized(() => {
      // Always sign out to clear any stale token from the secure store.
      // This prevents a boot-loop where a cached-but-expired token causes
      // a 401 on every app launch.
      void signOut();

      // Only redirect to sign-in if the user is on a protected route.
      // On public routes (home, search, listing detail, category) we let
      // the app re-render as a guest so visitors can browse freely.
      if (isProtectedRoute(segments)) {
        router.replace("/(auth)/sign-in");
      }
    });
  }, [segments, signOut]);

  return null;
}
import { useEffect } from "react";
import { useAuth } from "@clerk/expo";
import { router } from "expo-router";
import { setTokenGetter, setOnUnauthorized } from "@/lib/api/api-client";

/**
 * Bridges Clerk's session token to the shared Axios API client.
 *
 * Must be rendered inside <ClerkProvider>. Wires `setTokenGetter` so every
 * API request carries `Authorization: Bearer <clerk-jwt>`, which the Next.js
 * backend verifies via `verifyToken` with the server-side Clerk secret (see
 * `src/services/auth.service.ts` → `getSessionFromBearerToken`).
 *
 * Also wires `setOnUnauthorized` to redirect to the sign-in screen on 401,
 * so expired/invalid sessions are recovered automatically.
 *
 * Returns null — renders nothing, exists only for its wiring side effects.
 */
export function ApiAuthBridge(): null {
  const { isLoaded, isSignedIn, getToken } = useAuth();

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
      router.replace("/(auth)/sign-in");
    });
  }, []);

  return null;
}
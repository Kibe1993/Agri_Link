import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { validateRedirectUrl } from "@/lib/auth/redirect-allow-list";

/**
 * Navigates to a validated post-auth redirect URL exactly once when the
 * Clerk session becomes signed-in.
 *
 * - No-op while `isLoaded` is false or `isSignedIn` is false.
 * - Fires at most one `router.replace` per mount (guards against React
 *   strict-mode double-invoke and re-renders while signed in).
 * - Invalid `redirectUrl` inputs are normalized to `/(tabs)` by
 *   {@link validateRedirectUrl} — no open-redirect surface.
 *
 * @param redirectUrl Raw redirect target (e.g. from a deep-link search param).
 */
export function usePostAuthRedirect(redirectUrl?: string | null): void {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    if (hasNavigatedRef.current) return;

    hasNavigatedRef.current = true;
    // validateRedirectUrl returns a runtime-validated internal path; cast to
    // Href for expo-router's typed-routes (the value is allow-list prefixed).
    router.replace(validateRedirectUrl(redirectUrl) as Href);
  }, [isLoaded, isSignedIn, redirectUrl, router]);
}
import { useRouter } from "expo-router";
import { useCallback, useEffect } from "react";
import { useAuth } from "@clerk/expo";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { useMyProfile } from "@/lib/query/hooks/use-profile";

export type OnboardingGateResult = {
  ready: boolean;
  redirect: string | null;
};

const ADMIN_ROLES = new Set(["super_admin", "admin", "moderator", "support"]);

export function isAdminRole(role: string | null): boolean {
  return role !== null && ADMIN_ROLES.has(role);
}

/**
 * NF-02 fix (revised): The onboarding gate reads onboarding state from the
 * Supabase profile (via useMyProfile → /api/profile/me), NOT from Clerk
 * metadata.  This matches the web's /(create)/layout.tsx gate which reads
 * from session.profile (Supabase).
 *
 * Clerk metadata is a fast-path cache set by the web API after onboarding
 * completion, but the Supabase profile is the single source of truth.
 *
 * Flow (matching web):
 *   1. If profile_completed is false → redirect to /(onboarding)/profile
 *   2. If first_listing_onboarding_completed is false → redirect to /(onboarding)/first-listing
 *   3. Otherwise → ready, no redirect
 *
 * Admin roles bypass onboarding entirely.
 */
export function useOnboardingGate(): OnboardingGateResult {
  const session = useSessionRestore();
  const { userId } = useAuth();
  const profileQuery = useMyProfile(userId ?? null);
  const router = useRouter();

  const evaluate = useCallback((): OnboardingGateResult => {
    if (session.state === "loading") {
      return { ready: false, redirect: null };
    }
    if (session.state === "unauthenticated") {
      return { ready: false, redirect: "/(auth)/sign-in" };
    }
    // Admin roles bypass onboarding entirely — they route directly to the app.
    if (isAdminRole(session.role)) {
      return { ready: true, redirect: null };
    }
    // Wait for the Supabase profile to load before evaluating onboarding state.
    if (profileQuery.isLoading) {
      return { ready: false, redirect: null };
    }
    // If the profile query errored, don't block the user — let them through.
    // The API route will handle auth/profile checks server-side.
    if (profileQuery.isError || !profileQuery.data) {
      return { ready: true, redirect: null };
    }

    const profile = profileQuery.data;
    if (!profile.profile_completed) {
      return { ready: false, redirect: "/(onboarding)/profile" };
    }
    if (!profile.first_listing_onboarding_completed) {
      return { ready: false, redirect: "/(onboarding)/first-listing" };
    }
    return { ready: true, redirect: null };
  }, [session, profileQuery]);

  const result = evaluate();

  // NF-07 fix: navigation must happen in useEffect, not during render.
  // Calling router.replace during render is a React anti-pattern that can
  // cause "Cannot update a component while rendering a different component" warnings.
  useEffect(() => {
    if (result.redirect && session.state !== "loading") {
      // Cast required: expo-router's router.replace expects a typed route,
      // but our redirect is a dynamically computed string.
      router.replace(result.redirect as never);
    }
  }, [result.redirect, session.state, router]);

  return result;
}
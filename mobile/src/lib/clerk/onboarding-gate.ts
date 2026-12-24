import { useRouter } from "expo-router";
import { useCallback } from "react";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";

export type OnboardingGateResult = {
  ready: boolean;
  redirect: string | null;
};

export function useOnboardingGate(): OnboardingGateResult {
  const session = useSessionRestore();
  const router = useRouter();

  const evaluate = useCallback((): OnboardingGateResult => {
    if (session.state === "loading") {
      return { ready: false, redirect: null };
    }
    if (session.state === "unauthenticated") {
      return { ready: false, redirect: "/(auth)/sign-in" };
    }
    if (session.profileCompleted === false) {
      return { ready: false, redirect: "/(onboarding)/profile" };
    }
    if (session.firstListingOnboardingCompleted === false) {
      return { ready: false, redirect: "/(onboarding)/first-listing" };
    }
    return { ready: true, redirect: null };
  }, [session]);

  const result = evaluate();

  if (result.redirect && session.state !== "loading") {
    router.replace(result.redirect);
  }

  return result;
}
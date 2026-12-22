import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";

type SessionState = "loading" | "authenticated" | "unauthenticated";

interface SessionInfo {
  state: SessionState;
  userId: string | null;
  role: string | null;
  profileCompleted: boolean | null;
  firstListingOnboardingCompleted: boolean | null;
}

export function useSessionRestore(): SessionInfo {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { user } = useUser();
  const [sessionInfo, setSessionInfo] = useState<SessionInfo>({
    state: "loading",
    userId: null,
    role: null,
    profileCompleted: null,
    firstListingOnboardingCompleted: null,
  });

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !userId) {
      setSessionInfo({
        state: "unauthenticated",
        userId: null,
        role: null,
        profileCompleted: null,
        firstListingOnboardingCompleted: null,
      });
      return;
    }

    const role = (user?.publicMetadata?.role as string | undefined) ?? null;
    const profileCompleted =
      (user?.publicMetadata?.profile_completed as boolean | undefined) ?? null;
    const firstListingOnboardingCompleted =
      (user?.publicMetadata?.first_listing_onboarding_completed as boolean | undefined) ?? null;

    setSessionInfo({
      state: "authenticated",
      userId,
      role,
      profileCompleted,
      firstListingOnboardingCompleted,
    });
  }, [isLoaded, isSignedIn, userId, user]);

  return sessionInfo;
}

export function useSessionExpiredHandler(): (response: Response) => void {
  return (response: Response) => {
    if (response.status === 401) {
      router.replace("/(auth)/sign-in");
    }
  };
}
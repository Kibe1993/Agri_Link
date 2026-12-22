import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { useAuth } from "@clerk/expo";
import { LoadingState } from "@/components/primitives/states";

interface SessionGuardProps {
  children: ReactNode;
  requireAuth?: boolean;
}

export function SessionGuard({ children, requireAuth = true }: SessionGuardProps) {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <LoadingState label="Loading..." />;
  }

  if (requireAuth && !isSignedIn) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return <>{children}</>;
}

export function useSessionGuard() {
  const { isLoaded, isSignedIn } = useAuth();
  return {
    isLoaded,
    isAuthenticated: isSignedIn === true,
    isVisitor: isLoaded && isSignedIn === false,
  };
}
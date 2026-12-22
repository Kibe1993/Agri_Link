import { ClerkProvider } from "@clerk/expo";
import type { ReactNode } from "react";
import { tokenCache } from "./token-cache";
import { getEnv } from "@/lib/env";

interface ClerkAuthProviderProps {
  children: ReactNode;
}

export function ClerkAuthProvider({ children }: ClerkAuthProviderProps) {
  const env = getEnv();
  return (
    <ClerkProvider
      publishableKey={env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY}
      tokenCache={tokenCache}
    >
      {children}
    </ClerkProvider>
  );
}
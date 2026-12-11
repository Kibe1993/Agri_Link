"use client";

import { useAuth, UserButton } from "@clerk/nextjs";
import { SiteHeaderContent } from "./site-header-content";

export function AuthenticatedSiteHeader() {
  const { isSignedIn } = useAuth();
  return (
    <SiteHeaderContent
      isSignedIn={Boolean(isSignedIn)}
      userButton={isSignedIn ? <UserButton /> : undefined}
    />
  );
}

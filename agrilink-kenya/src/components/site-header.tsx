"use client";

import dynamic from "next/dynamic";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";
import { SiteHeaderContent } from "./site-header-content";

const AuthenticatedSiteHeader = dynamic(
  () => import("./authenticated-site-header").then((module) => module.AuthenticatedSiteHeader),
  { ssr: false },
);

export function SiteHeader() {
  return hasValidClerkPublishableKey ? (
    <AuthenticatedSiteHeader />
  ) : (
    <SiteHeaderContent isSignedIn={false} />
  );
}

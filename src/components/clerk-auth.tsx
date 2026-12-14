"use client";

import { SignIn, SignUp } from "@clerk/nextjs";

export function ClerkSignIn({
  fallbackRedirectUrl,
}: {
  fallbackRedirectUrl?: string;
}) {
  return <SignIn fallbackRedirectUrl={fallbackRedirectUrl} />;
}

export function ClerkSignUp() {
  return <SignUp />;
}
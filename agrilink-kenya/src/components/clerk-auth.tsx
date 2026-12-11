"use client";

import dynamic from "next/dynamic";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";

const SignIn = dynamic(
  () => import("@clerk/nextjs").then((module) => module.SignIn),
  { ssr: false },
);
const SignUp = dynamic(
  () => import("@clerk/nextjs").then((module) => module.SignUp),
  { ssr: false },
);

function ClerkUnavailableMessage() {
  return (
    <p role="status">
      Account access is unavailable because this environment does not have a valid Clerk publishable key.
    </p>
  );
}

export function ClerkSignIn() {
  return hasValidClerkPublishableKey ? <SignIn /> : <ClerkUnavailableMessage />;
}

export function ClerkSignUp() {
  return hasValidClerkPublishableKey ? <SignUp /> : <ClerkUnavailableMessage />;
}

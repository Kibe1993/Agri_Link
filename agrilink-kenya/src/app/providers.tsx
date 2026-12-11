"use client";

import dynamic from "next/dynamic";
import { QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode } from "react";
import { hasValidClerkPublishableKey, clerkPublishableKey } from "@/lib/clerk-config";
import { getQueryClient } from "@/lib/query-client";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

const ClerkProvider = dynamic(
  () => import("@clerk/nextjs").then((module) => module.ClerkProvider),
  { ssr: false },
);

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  const app = (
    <QueryClientProvider client={queryClient}>
      {children}
      <ServiceWorkerRegister />
    </QueryClientProvider>
  );

  return hasValidClerkPublishableKey ? (
    <ClerkProvider publishableKey={clerkPublishableKey}>{app}</ClerkProvider>
  ) : (
    app
  );
}

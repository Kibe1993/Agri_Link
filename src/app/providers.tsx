"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/nextjs";
import { type ReactNode } from "react";
import { getQueryClient } from "@/lib/query-client";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <ClerkProvider>
      <QueryClientProvider client={queryClient}>
        {children}
        <ServiceWorkerRegister />
      </QueryClientProvider>
    </ClerkProvider>
  );
}
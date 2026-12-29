"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { type ReactNode } from "react";
import { getQueryClient } from "@/lib/query-client";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { ToastProvider } from "@/components/ui/toast-provider";

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <ClerkProvider>
      <ThemeProvider attribute="data-theme" defaultTheme="light" enableSystem>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            {children}
            <ServiceWorkerRegister />
          </ToastProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}
"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    const register = () => {
      const cacheVersion = process.env.NEXT_PUBLIC_SW_CACHE_VERSION ?? "dev";
      navigator.serviceWorker.register(`/sw.js?v=${cacheVersion}`).catch(() => {
        // Registration failure is non-fatal — app still works online.
      });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }, []);

  return null;
}
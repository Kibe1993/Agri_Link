/* eslint-disable */
/* Agrilink Kenya service worker — allowlist-based caching with privacy-safe header inspection */

const CACHE_VERSION = new URL(self.location.href).searchParams.get("v") ?? "dev";
const STATIC_CACHE = `agrilink-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `agrilink-runtime-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline";

const APP_SHELL = [
  "/",
  OFFLINE_URL,
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

const PRIVATE_PATH_PREFIXES = [
  "/dashboard/",
  "/admin/",
  "/onboarding",
  "/sign-in",
  "/sign-up",
  "/api/payments/",
  "/api/admin/",
  "/api/notifications",
  "/api/favorites",
  "/api/buyer-requests",
  "/api/listings/",
  "/api/profile/",
  "/api/webhooks/",
];

const CACHEABLE_NAVIGATIONS = [
  "/",
  "/marketplace",
  "/about",
  "/how-it-works",
  "/contact",
  "/safety",
  "/terms",
  "/privacy",
  "/pricing",
  "/help",
  "/buyer-requests",
];

function isPrivatePath(pathname) {
  return PRIVATE_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isCacheableNavigation(pathname) {
  return CACHEABLE_NAVIGATIONS.includes(pathname);
}

function isListingDetail(pathname) {
  return pathname.startsWith("/listings/");
}

function isCacheableResponse(response) {
  const cacheControl = response.headers.get("Cache-Control");
  if (!cacheControl) return true;
  const directives = cacheControl.toLowerCase().split(",").map((d) => d.trim());
  if (directives.includes("private")) return false;
  if (directives.includes("no-store")) return false;
  if (directives.includes("no-cache")) return false;
  return true;
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    /\.(?:css|js|woff2?|ttf|png|jpg|jpeg|svg|avif|webp)$/.test(url.pathname)
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") return;
  if (url.origin !== self.location.origin) return;
  if (isPrivatePath(url.pathname)) return;

  if (request.mode === "navigate") {
    if (isListingDetail(url.pathname)) {
      event.respondWith(
        fetch(request).catch(() => caches.match(OFFLINE_URL))
      );
      return;
    }

    if (isCacheableNavigation(url.pathname)) {
      event.respondWith(
        caches.match(request).then((cached) => {
          if (cached) {
            fetch(request)
              .then((response) => {
                if (response.ok && isCacheableResponse(response)) {
                  const copy = response.clone();
                  caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
                }
              })
              .catch(() => {});
            return cached;
          }
          return fetch(request)
            .then((response) => {
              if (response.ok && isCacheableResponse(response)) {
                const copy = response.clone();
                caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
              }
              return response;
            })
            .catch(() => caches.match(OFFLINE_URL));
        })
      );
      return;
    }

    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL))
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});
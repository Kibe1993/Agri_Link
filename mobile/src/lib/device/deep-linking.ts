import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useEffect, useCallback } from "react";

type DeepLinkTarget = {
  route: string;
  params: Record<string, string>;
};

export function parseDeepLink(url: string): DeepLinkTarget | null {
  try {
    const parsed = Linking.parse(url);
    const path = parsed.path ?? "";
    const rawParams = parsed.queryParams ?? {};
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(rawParams)) {
      if (typeof value === "string") {
        params[key] = value;
      } else if (Array.isArray(value) && value.length > 0) {
        params[key] = value[0] ?? "";
      }
    }

    if (path.startsWith("listing/")) {
      const id = path.split("/")[1] ?? "";
      return { route: `/listing/${id}`, params };
    }

    if (path.startsWith("profile/")) {
      const username = path.split("/")[1] ?? "";
      return { route: `/profile/${username}`, params };
    }

    if (path === "notifications") {
      return { route: "/(tabs)/notifications", params };
    }

    if (path === "create") {
      return { route: "/(tabs)/create", params };
    }

    return null;
  } catch {
    return null;
  }
}

export function useDeepLinkHandler() {
  const router = useRouter();

  const handleDeepLink = useCallback(
    (url: string) => {
      const target = parseDeepLink(url);
      if (target) {
        // Cast required: expo-router's router.push expects a typed route,
        // but our deep link route is a dynamically computed string.
        router.push({ pathname: target.route as never, params: target.params });
      }
    },
    [router],
  );

  // NF-13 fix: Subscribe to OS deep link events.
  // Previously, the hook only exposed handleDeepLink for manual calls but
  // never subscribed to the OS events. This meant deep links that opened
  // the app or were received while the app was running were silently ignored.
  useEffect(() => {
    // Handle the initial URL (app opened via deep link).
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    // Subscribe to URL events (app already running, deep link received).
    const subscription = Linking.addEventListener("url", ({ url }) => {
      handleDeepLink(url);
    });

    return () => {
      subscription.remove();
    };
  }, [handleDeepLink]);

  return { handleDeepLink };
}
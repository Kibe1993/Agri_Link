import * as Linking from "expo-linking";
import { useRouter } from "expo-router";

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

  const handleDeepLink = (url: string) => {
    const target = parseDeepLink(url);
    if (target) {
      router.push({ pathname: target.route, params: target.params });
    }
  };

  return { handleDeepLink };
}
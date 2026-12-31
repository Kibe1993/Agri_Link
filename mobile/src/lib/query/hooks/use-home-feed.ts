import { useAuth } from "@clerk/expo";
import { useDiscoveryFeed } from "./use-discovery-feed";
import { useSearch } from "./use-search";
import type { DiscoveryFeedItem } from "@/types/discovery-feed.types";
import type { ListingSummary } from "@/types/search.types";

/** Which feed source produced the current items. */
export type HomeFeedSource = "public" | "discovery" | null;

/** Unified result shape returned by {@link useHomeFeed}. */
export interface HomeFeedResult {
  items: Array<DiscoveryFeedItem | ListingSummary>;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  source: HomeFeedSource;
  isFetching: boolean;
}

const NOOP = () => {};

/**
 * Single session-state-driven decision point for the home feed.
 *
 * - While Clerk is loading: both queries disabled, `source: null`.
 * - Signed-out visitors: public `/api/search` feed (no auth, no redirect),
 *   `source: "public"`. Mirrors the web home's `getRecentListings`.
 * - Signed-in users: personalized `/api/discovery-feed`, `source: "discovery"`.
 *   If the discovery feed returns 0 items (e.g. new user with no history),
 *   falls back to the public search feed so the home page is never empty.
 *
 * The search query is always enabled once `isLoaded` so the fallback is
 * instant when the discovery feed comes back empty.
 */
export function useHomeFeed(page = 1, pageSize = 20): HomeFeedResult {
  const { isLoaded, isSignedIn } = useAuth();

  const searchEnabled = isLoaded;
  const discoveryEnabled = isLoaded && isSignedIn;

  const searchQuery = useSearch(
    { sort: "recent", page, pageSize },
    { enabled: searchEnabled },
  );
  const discoveryQuery = useDiscoveryFeed(page, pageSize, {
    enabled: discoveryEnabled,
  });

  if (!isLoaded) {
    return {
      items: [],
      isLoading: true,
      isError: false,
      error: null,
      refetch: NOOP,
      source: null,
      isFetching: false,
    };
  }

  if (isSignedIn) {
    const discoveryData = discoveryQuery.data;
    const discoveryItems = discoveryData?.items ?? [];

    // Fall back to public search when discovery feed has items
    if (discoveryItems.length > 0 && !discoveryQuery.isError) {
      return {
        items: discoveryItems,
        isLoading: discoveryQuery.isLoading,
        isError: false,
        error: null,
        refetch: () => void discoveryQuery.refetch(),
        source: "discovery",
        isFetching: discoveryQuery.isFetching,
      };
    }

    // Discovery empty, loading, or errored — use search results as fallback
    const searchData = searchQuery.data;
    return {
      items: searchData?.results ?? [],
      isLoading: searchQuery.isLoading,
      isError: searchQuery.isError,
      error: searchQuery.error,
      refetch: () => void searchQuery.refetch(),
      source: "public",
      isFetching: searchQuery.isFetching,
    };
  }

  const data = searchQuery.data;
  return {
    items: data?.results ?? [],
    isLoading: searchQuery.isLoading,
    isError: searchQuery.isError,
    error: searchQuery.error,
    refetch: () => void searchQuery.refetch(),
    source: "public",
    isFetching: searchQuery.isFetching,
  };
}
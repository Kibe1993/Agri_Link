import { QueryClient, focusManager } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { persistQueryClient } from "@tanstack/react-query-persist-client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 2,
      gcTime: 1000 * 60 * 30,
      networkMode: "offlineFirst",
    },
    mutations: {
      retry: 0,
      networkMode: "online",
    },
  },
});

// Wire TanStack Query's focusManager to React Native's AppState so that
// refetchOnWindowFocus: true triggers when the app returns to foreground.
if (typeof AppState !== "undefined") {
  const subscription = AppState.addEventListener("change", (state) => {
    focusManager.setFocused(state === "active");
  });
  // Keep the subscription alive for the app lifetime — no cleanup needed.
  void subscription;
}

// L-23 fix: Persist query cache to AsyncStorage so cached data survives
// app restarts. This reduces API calls on startup and enables offline-first
// behaviour. The persister is initialized asynchronously — the app starts
// with an empty cache and the persisted state is restored when ready.
const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "agrilink-query-cache",
  throttleTime: 2000,
});

void persistQueryClient({
  queryClient,
  persister: asyncStoragePersister,
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => {
      // Don't persist queries that are loading or have errors.
      return query.state.status === "success";
    },
  },
});
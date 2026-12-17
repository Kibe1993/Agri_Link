"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios-client";

const FIVE_MIN = 5 * 60 * 1000;
const ONE_MIN = 60 * 1000;
const THIRTY_SEC = 30 * 1000;

type ProfileOverviewResponse = {
  profile: unknown;
  stats: { posts: number; saved: number; followers: number };
};

type ProfilePostsResponse = { posts: unknown[] };
type ProfileCreditsResponse = { summary: unknown; transactions: unknown[] };
type ProfilePaymentsResponse = { payments: unknown[] };
type ProfileSubscriptionsResponse = { subscriptions: unknown[] };
type ProfileSavedResponse = { listings: unknown[]; sellers: unknown[] };
type ProfileSettingsResponse = { profile: unknown };
type ProfileVerificationResponse = { submissions: unknown[] };

type PostsFilter = { filter?: string; page?: number };

export function useProfileOverview(username: string, isOwner: boolean) {
  return useQuery<ProfileOverviewResponse>({
    queryKey: ["profile", username, "overview"],
    queryFn: async () => (await apiClient.get(`/profile/${username}`)).data,
    staleTime: FIVE_MIN,
    enabled: !!username,
    meta: { isOwner },
  });
}

export function useProfilePosts(username: string, filters?: PostsFilter) {
  return useQuery<ProfilePostsResponse>({
    queryKey: ["profile", username, "posts", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.filter) params.set("filter", filters.filter);
      if (filters?.page) params.set("page", String(filters.page));
      const qs = params.toString();
      return (await apiClient.get(`/profile/${username}/posts${qs ? `?${qs}` : ""}`)).data;
    },
    staleTime: ONE_MIN,
    enabled: !!username,
  });
}

export function useProfileCredits(username: string) {
  return useQuery<ProfileCreditsResponse>({
    queryKey: ["profile", username, "credits"],
    queryFn: async () => (await apiClient.get(`/profile/${username}/credits`)).data,
    staleTime: THIRTY_SEC,
    enabled: !!username,
  });
}

export function useProfilePayments(username: string) {
  return useQuery<ProfilePaymentsResponse>({
    queryKey: ["profile", username, "payments"],
    queryFn: async () => (await apiClient.get(`/profile/${username}/payments`)).data,
    staleTime: ONE_MIN,
    enabled: !!username,
  });
}

export function useProfileSubscriptions(username: string) {
  return useQuery<ProfileSubscriptionsResponse>({
    queryKey: ["profile", username, "subscriptions"],
    queryFn: async () => (await apiClient.get(`/profile/${username}/subscriptions`)).data,
    staleTime: ONE_MIN,
    enabled: !!username,
  });
}

export function useProfileSaved(username: string) {
  return useQuery<ProfileSavedResponse>({
    queryKey: ["profile", username, "saved"],
    queryFn: async () => (await apiClient.get(`/profile/${username}/saved`)).data,
    staleTime: ONE_MIN,
    enabled: !!username,
  });
}

export function useProfileSettings(username: string) {
  return useQuery<ProfileSettingsResponse>({
    queryKey: ["profile", username, "settings"],
    queryFn: async () => (await apiClient.get(`/profile/${username}/settings`)).data,
    staleTime: FIVE_MIN,
    enabled: !!username,
  });
}

export function useProfileVerification(username: string) {
  return useQuery<ProfileVerificationResponse>({
    queryKey: ["profile", username, "verification"],
    queryFn: async () => (await apiClient.get(`/profile/${username}/verification/submissions`)).data,
    staleTime: ONE_MIN,
    enabled: !!username,
  });
}

export function useUpdateProfileSettings(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: Record<string, unknown>) =>
      (await apiClient.patch(`/profile/${username}/settings`, values)).data,
    onMutate: async (values) => {
      const queryKey = ["profile", username, "settings"];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ProfileSettingsResponse>(queryKey);
      if (previous) {
        queryClient.setQueryData<ProfileSettingsResponse>(queryKey, {
          ...previous,
          profile: { ...(previous.profile as Record<string, unknown>), ...values },
        });
      }
      return { previous };
    },
    onError: (_error, _values, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["profile", username, "settings"], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", username, "settings"] });
      queryClient.invalidateQueries({ queryKey: ["profile", username, "overview"] });
    },
  });
}

export function useToggleSavedSeller(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ sellerId, save }: { sellerId: string; save: boolean }) => {
      if (save) {
        return (await apiClient.post(`/profile/${username}/saved/sellers/${sellerId}`)).data;
      }
      return (await apiClient.delete(`/profile/${username}/saved/sellers/${sellerId}`)).data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", username, "saved"] });
    },
  });
}

type ListingAction = { listingId: string; action: "pause" | "resume" | "renew" | "delete" };

export function useListingAction(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ listingId, action }: ListingAction) => {
      const method = action === "delete" ? "delete" : "patch";
      return (await apiClient.request({
        method,
        url: `/listings/${listingId}`,
        data: action === "delete" ? undefined : { action },
      })).data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", username, "posts"] });
      queryClient.invalidateQueries({ queryKey: ["profile", username, "overview"] });
    },
  });
}
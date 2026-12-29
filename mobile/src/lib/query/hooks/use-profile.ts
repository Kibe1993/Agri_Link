import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import {
  getProfile,
  getProfileOverview,
  getPublicProfile,
  getMyProfile,
  getMyCreditBalance,
  updateProfile,
  updateMyProfile,
  updateProfileSettings,
  deleteAccount,
  getCredits,
  getCreditBalance,
  getPaymentHistory,
  getSavedListings,
} from "@/services/profile.service";
import type { Profile } from "@/types/auth.types";

/**
 * useMyProfile — fetches the authenticated user's own profile via
 * /api/profile/me (resolved by Clerk user ID, not username).
 * Pass `clerkUserId` (user.id from Clerk) — always present for signed-in users.
 */
export function useMyProfile(clerkUserId: string | null) {
  return useQuery({
    queryKey: clerkUserId ? ["profile", "me", clerkUserId] : ["profile", "me"],
    queryFn: async () => {
      const result = await getMyProfile();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load profile");
      }
      return result.data;
    },
    enabled: !!clerkUserId,
  });
}


/**
 * useMyCreditBalance — fetches the authenticated user's credit balance via
 * /api/profile/me/credits/balance (resolved by Clerk user ID).
 */
export function useMyCreditBalance(clerkUserId: string | null) {
  return useQuery({
    queryKey: clerkUserId ? ["credits", "me", clerkUserId] : ["credits", "me"],
    queryFn: async () => {
      const result = await getMyCreditBalance();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load credit balance");
      }
      return result.data;
    },
    enabled: !!clerkUserId,
    refetchOnWindowFocus: true,
  });
}

/**
 * useUpdateMyProfile — updates the authenticated user's own profile via
 * PATCH /api/profile/me (resolved by Clerk user ID, not username).
 */
export function useUpdateMyProfile(clerkUserId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Profile>) => {
      const result = await updateMyProfile(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to update profile");
      }
      return result.data;
    },
    onSuccess: () => {
      if (clerkUserId) {
        queryClient.invalidateQueries({ queryKey: ["profile", "me", clerkUserId] });
      }
    },
  });
}

export function useProfile(username: string | null) {
  return useQuery({
    queryKey: username ? queryKeys.profile(username) : ["profile"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getProfile(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load profile");
      }
      return result.data;
    },
    enabled: !!username,
  });
}

export function useProfileOverview(username: string | null) {
  return useQuery({
    queryKey: username ? [...queryKeys.profile(username), "overview"] : ["profile", "overview"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getProfileOverview(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load profile overview");
      }
      return result.data;
    },
    enabled: !!username,
  });
}

export function usePublicProfile(username: string | null) {
  return useQuery({
    queryKey: username ? [...queryKeys.profile(username), "public"] : ["profile", "public"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getPublicProfile(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load profile");
      }
      return result.data;
    },
    enabled: !!username,
  });
}

export function useUpdateProfile(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Profile>) => {
      const result = await updateProfile(username, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to update profile");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile(username) });
    },
  });
}

export function useUpdateProfileSettings(username: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => {
      const result = await updateProfileSettings(username, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to update settings");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.profile(username) });
    },
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: async () => {
      const result = await deleteAccount();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to delete account");
      }
      return result.data;
    },
  });
}

export function useCredits(username: string | null) {
  return useQuery({
    queryKey: username ? queryKeys.profileCredits(username) : ["credits"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getCredits(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load credits");
      }
      return result.data;
    },
    enabled: !!username,
    refetchOnWindowFocus: true,
  });
}

export function useCreditBalance(username: string | null) {
  return useQuery({
    queryKey: username ? [...queryKeys.profileCredits(username), "balance"] : ["credits", "balance"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getCreditBalance(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load credit balance");
      }
      return result.data;
    },
    enabled: !!username,
  });
}

export function usePaymentHistory(username: string | null) {
  return useQuery({
    queryKey: username ? queryKeys.profilePayments(username) : ["payments"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getPaymentHistory(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load payment history");
      }
      return result.data;
    },
    enabled: !!username,
  });
}

export function useSavedListings(username: string | null) {
  return useQuery({
    queryKey: username ? queryKeys.profileSaved(username) : ["saved"],
    queryFn: async () => {
      if (!username) throw new Error("Username required");
      const result = await getSavedListings(username);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load saved listings");
      }
      return result.data;
    },
    enabled: !!username,
  });
}
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios-client";
import type { Notification } from "@/types/notification.types";

const NOTIFICATIONS_KEY = ["notifications"] as const;
const UNREAD_COUNT_KEY = ["notifications", "unread-count"] as const;

type NotificationsResponse = {
  notifications: Notification[];
  total: number;
  hasMore: boolean;
};

type UnreadCountResponse = {
  count: number;
};

/** Fetch the current user's notifications. */
export function useNotifications(page = 1, pageSize = 50) {
  return useQuery<NotificationsResponse>({
    queryKey: [...NOTIFICATIONS_KEY, { page, pageSize }],
    queryFn: async () => {
      const { data } = await apiClient.get<NotificationsResponse>(
        `/notifications?page=${page}&pageSize=${pageSize}`,
      );
      return data;
    },

  });
}

/** Fetch the unread notification count (polled every 60s). */
export function useUnreadNotificationCount() {
  return useQuery<number>({
    queryKey: UNREAD_COUNT_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<UnreadCountResponse>("/notifications/unread-count");
      return data.count;
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

/** Mark a single notification as read. */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      await apiClient.patch(`/notifications/${notificationId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: UNREAD_COUNT_KEY });
    },
  });
}

/** Mark all notifications as read. */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await apiClient.post("/notifications");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: UNREAD_COUNT_KEY });
    },
  });
}

/** Delete a notification. */
export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (notificationId: string) => {
      await apiClient.delete(`/notifications/${notificationId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: UNREAD_COUNT_KEY });
    },
  });
}
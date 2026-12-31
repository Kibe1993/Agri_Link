import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { NOTIFICATION_UNREAD_POLL_INTERVAL_MS } from "@/lib/constants/notification-polling.constants";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount,
} from "@/services/notification.service";

export function useNotifications(page = 1, pageSize = 20) {
  return useQuery({
    queryKey: [...queryKeys.notifications, page, pageSize] as const,
    queryFn: async () => {
      const result = await getNotifications(page, pageSize);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load notifications");
      }
      return result.data;
    },
  });
}

export function useUnreadNotificationCount(enabled: boolean = true) {
  return useQuery({
    queryKey: [...queryKeys.notifications, "unread-count"] as const,
    queryFn: async () => {
      const result = await getUnreadCount();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load unread count");
      }
      return result.data;
    },
    enabled,
    refetchInterval: enabled ? NOTIFICATION_UNREAD_POLL_INTERVAL_MS : false,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const result = await markNotificationRead(id);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to mark notification");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const result = await markAllNotificationsRead();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to mark all notifications");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
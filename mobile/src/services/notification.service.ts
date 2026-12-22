import { apiGet, apiPatch } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Notification } from "@/types/notification.types";

export async function getNotifications(page = 1, pageSize = 20): Promise<ApiResult<{ items: Notification[]; total: number; hasMore: boolean }>> {
  return apiGet<{ items: Notification[]; total: number; hasMore: boolean }>(endpoints.notifications, { page, pageSize });
}

export async function markNotificationRead(id: string): Promise<ApiResult<{ updated: boolean }>> {
  return apiPatch<{ updated: boolean }>(endpoints.notification(id), { is_read: true });
}

export async function markAllNotificationsRead(): Promise<ApiResult<{ updated: boolean }>> {
  return apiPatch<{ updated: boolean }>(endpoints.notifications, { mark_all_read: true });
}

export async function getUnreadCount(): Promise<ApiResult<{ count: number }>> {
  return apiGet<{ count: number }>(`${endpoints.notifications}/unread-count`);
}
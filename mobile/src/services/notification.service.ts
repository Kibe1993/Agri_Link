import { apiGet, apiPost, apiPatch, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Notification } from "@/types/notification.types";

/** S1: web returns {notifications: [...]}, map to {items, total, hasMore} */
export async function getNotifications(page = 1, pageSize = 20): Promise<ApiResult<{ items: Notification[]; total: number; hasMore: boolean }>> {
  try {
    const response = await getApiClient().get(endpoints.notifications, { params: { page, pageSize } });
    const body = response.data as { notifications?: Notification[]; total?: number; hasMore?: boolean };
    const items = body.notifications ?? [];
    const total = body.total ?? items.length;
    const hasMore = body.hasMore ?? (items.length === pageSize);
    return ok({ items, total, hasMore });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S3: web returns {success: true}, map to {updated: boolean} */
export async function markNotificationRead(id: string): Promise<ApiResult<{ updated: boolean }>> {
  const result = await apiPatch<{ success?: boolean }>(endpoints.notification(id), { is_read: true });
  if (!result.ok) {
    return fail(result.error ?? { code: "unknown_error", message: "Unknown error", statusCode: 0 });
  }
  return ok({ updated: result.data?.success ?? true });
}

/** V3: web expects POST, not PATCH. S2: web returns {success: true}, map to {updated: boolean} */
export async function markAllNotificationsRead(): Promise<ApiResult<{ updated: boolean }>> {
  const result = await apiPost<{ success?: boolean }>(endpoints.notifications, { mark_all_read: true });
  if (!result.ok) {
    return fail(result.error ?? { code: "unknown_error", message: "Unknown error", statusCode: 0 });
  }
  return ok({ updated: result.data?.success ?? true });
}

export async function getUnreadCount(): Promise<ApiResult<{ count: number }>> {
  return apiGet<{ count: number }>(endpoints.notificationsUnreadCount);
}
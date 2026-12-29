import { apiGet, apiPatch } from "@/lib/api/api-client";
import type { ApiResult } from "@/lib/api/types";

export type NotificationPreferences = Record<string, boolean>;

/**
 * Fetches the user's notification preferences.
 * GET /api/profile/:username/notification-preferences
 */
export async function getNotificationPreferences(
  username: string,
): Promise<ApiResult<NotificationPreferences>> {
  const result = await apiGet<{ preferences: NotificationPreferences }>(
    `/api/profile/${username}/notification-preferences`,
  );
  if (!result.ok || !result.data) {
    return { ok: false, data: null, error: result.error };
  }
  return { ok: true, data: result.data.preferences ?? {}, error: null };
}

/**
 * Updates the user's notification preferences.
 * PATCH /api/profile/:username/notification-preferences
 */
export async function updateNotificationPreferences(
  username: string,
  preferences: NotificationPreferences,
): Promise<ApiResult<NotificationPreferences>> {
  const result = await apiPatch<{ preferences: NotificationPreferences }>(
    `/api/profile/${username}/notification-preferences`,
    preferences,
  );
  if (!result.ok || !result.data) {
    return { ok: false, data: null, error: result.error };
  }
  return { ok: true, data: result.data.preferences ?? {}, error: null };
}
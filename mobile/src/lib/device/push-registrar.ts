import * as Notifications from "expo-notifications";
import { apiPost } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";

export async function registerForPushNotifications(): Promise<{ granted: boolean; token: string | null }> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return { granted: false, token: null };
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;
    await apiPost(endpoints.notificationsRegister, { token });
    return { granted: true, token };
  } catch {
    return { granted: true, token: null };
  }
}

export async function unregisterFromPushNotifications(): Promise<void> {
  try {
    await apiPost(endpoints.notificationsUnregister, {});
  } catch {
    // silently handle
  }
}
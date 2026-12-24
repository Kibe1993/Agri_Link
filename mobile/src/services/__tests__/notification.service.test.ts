jest.mock("@/lib/api/api-client", () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiPatch: jest.fn(),
  apiDelete: jest.fn(),
}));

import { apiGet, apiPatch } from "@/lib/api/api-client";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount,
} from "@/services/notification.service";

const mockApiGet = apiGet as jest.MockedFunction<typeof apiGet>;
const mockApiPatch = apiPatch as jest.MockedFunction<typeof apiPatch>;

describe("notification.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getNotifications", () => {
    it("calls the notifications endpoint with pagination", async () => {
      const mockData = { items: [], total: 0, hasMore: false };
      mockApiGet.mockResolvedValue({ ok: true, data: mockData, error: null });

      const result = await getNotifications(1, 20);

      expect(mockApiGet).toHaveBeenCalledWith("/notifications", { page: 1, pageSize: 20 });
      expect(result.ok).toBe(true);
      expect(result.data).toEqual(mockData);
    });

    it("uses default pagination", async () => {
      mockApiGet.mockResolvedValue({ ok: true, data: { items: [], total: 0, hasMore: false }, error: null });

      await getNotifications();

      expect(mockApiGet).toHaveBeenCalledWith("/notifications", { page: 1, pageSize: 20 });
    });
  });

  describe("markNotificationRead", () => {
    it("patches the specific notification", async () => {
      mockApiPatch.mockResolvedValue({ ok: true, data: { updated: true }, error: null });

      const result = await markNotificationRead("notif-123");

      expect(mockApiPatch).toHaveBeenCalledWith("/notifications/notif-123", { is_read: true });
      expect(result.ok).toBe(true);
    });
  });

  describe("markAllNotificationsRead", () => {
    it("patches the notifications collection", async () => {
      mockApiPatch.mockResolvedValue({ ok: true, data: { updated: true }, error: null });

      const result = await markAllNotificationsRead();

      expect(mockApiPatch).toHaveBeenCalledWith("/notifications", { mark_all_read: true });
      expect(result.ok).toBe(true);
    });
  });

  describe("getUnreadCount", () => {
    it("calls the unread-count endpoint", async () => {
      mockApiGet.mockResolvedValue({ ok: true, data: { count: 5 }, error: null });

      const result = await getUnreadCount();

      expect(mockApiGet).toHaveBeenCalledWith("/notifications/unread-count");
      expect(result.ok).toBe(true);
      expect(result.data?.count).toBe(5);
    });
  });
});
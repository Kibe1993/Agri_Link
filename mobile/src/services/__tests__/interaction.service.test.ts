jest.mock("@/lib/api/api-client", () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiPatch: jest.fn(),
  apiDelete: jest.fn(),
}));

import { apiGet, apiPost, apiDelete } from "@/lib/api/api-client";
import {
  getComments,
  postComment,
  deleteComment,
  toggleFavorite,
  getFavorites,
  removeFavorite,
} from "@/services/interaction.service";

const mockApiGet = apiGet as jest.MockedFunction<typeof apiGet>;
const mockApiPost = apiPost as jest.MockedFunction<typeof apiPost>;
const mockApiDelete = apiDelete as jest.MockedFunction<typeof apiDelete>;

describe("interaction.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getComments", () => {
    it("calls the comments endpoint with pagination", async () => {
      mockApiGet.mockResolvedValue({ ok: true, data: { items: [], page: 1, pageSize: 20, total: 0, hasMore: false }, error: null });

      const result = await getComments("listings", "listing-1", { page: 1, pageSize: 20 });

      expect(result.ok).toBe(true);
      expect(mockApiGet).toHaveBeenCalled();
    });

    it("rejects invalid pagination", async () => {
      const result = await getComments("listings", "listing-1", { page: 0, pageSize: 20 });

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe("validation.failed");
    });
  });

  describe("postComment", () => {
    it("rejects empty body", async () => {
      const result = await postComment("listings", "listing-1", { body: "" });

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe("validation.failed");
    });

    it("accepts valid comment", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { id: "comment-1" }, error: null });

      const result = await postComment("listings", "listing-1", { body: "Hello" });

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalled();
    });
  });

  describe("deleteComment", () => {
    it("calls delete endpoint", async () => {
      mockApiDelete.mockResolvedValue({ ok: true, data: { deleted: true }, error: null });

      const result = await deleteComment("comment-1");

      expect(result.ok).toBe(true);
      expect(mockApiDelete).toHaveBeenCalledWith("/comments/comment-1");
    });
  });

  describe("toggleFavorite", () => {
    it("posts to favorites endpoint", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { favorited: true }, error: null });

      const result = await toggleFavorite("listing-1");

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalledWith("/favorites/listing-1", {});
    });
  });

  describe("getFavorites", () => {
    it("calls favorites endpoint", async () => {
      mockApiGet.mockResolvedValue({ ok: true, data: { items: [] }, error: null });

      const result = await getFavorites();

      expect(result.ok).toBe(true);
      expect(mockApiGet).toHaveBeenCalledWith("/favorites");
    });
  });

  describe("removeFavorite", () => {
    it("calls delete on favorites endpoint", async () => {
      mockApiDelete.mockResolvedValue({ ok: true, data: { removed: true }, error: null });

      const result = await removeFavorite("listing-1");

      expect(result.ok).toBe(true);
      expect(mockApiDelete).toHaveBeenCalledWith("/favorites/listing-1");
    });
  });
});
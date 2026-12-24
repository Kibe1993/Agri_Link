jest.mock("@/lib/api/api-client", () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiPatch: jest.fn(),
  apiDelete: jest.fn(),
}));

import { apiPost } from "@/lib/api/api-client";
import { reportComment, setOfferingReaction, setCommentReaction } from "@/services/interaction.service";

const mockApiPost = apiPost as jest.MockedFunction<typeof apiPost>;

describe("interaction.service — moderation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("reportComment", () => {
    it("rejects invalid reason", async () => {
      const result = await reportComment("comment-1", {
        reason: "invalid_reason" as never,
        description: "test",
      });

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe("validation.failed");
    });

    it("accepts valid report", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { reported: true }, error: null });

      const result = await reportComment("comment-1", { reason: "spam" });

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalledWith("/comments/comment-1/reports", { reason: "spam" });
    });

    it("accepts report with description", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { reported: true }, error: null });

      const result = await reportComment("comment-1", { reason: "spam", description: "This is spam" });

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalledWith("/comments/comment-1/reports", { reason: "spam", description: "This is spam" });
    });
  });

  describe("setOfferingReaction", () => {
    it("rejects invalid reaction", async () => {
      const result = await setOfferingReaction("listings", "listing-1", { reaction: "love" as never });

      expect(result.ok).toBe(false);
      expect(result.error?.code).toBe("validation.failed");
    });

    it("accepts like", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { ownReaction: "like", likeCount: 1, dislikeCount: 0 }, error: null });

      const result = await setOfferingReaction("listings", "listing-1", { reaction: "like" });

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalledWith("/offerings/listings/listing-1/reaction", { reaction: "like" });
    });

    it("accepts null reaction (removal)", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { ownReaction: null, likeCount: 0, dislikeCount: 0 }, error: null });

      const result = await setOfferingReaction("listings", "listing-1", { reaction: null });

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalledWith("/offerings/listings/listing-1/reaction", { reaction: null });
    });
  });

  describe("setCommentReaction", () => {
    it("accepts dislike", async () => {
      mockApiPost.mockResolvedValue({ ok: true, data: { ownReaction: "dislike", likeCount: 0, dislikeCount: 1 }, error: null });

      const result = await setCommentReaction("comment-1", { reaction: "dislike" });

      expect(result.ok).toBe(true);
      expect(mockApiPost).toHaveBeenCalledWith("/comments/comment-1/reaction", { reaction: "dislike" });
    });
  });
});
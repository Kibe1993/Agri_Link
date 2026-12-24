import { createCommentSchema, editCommentSchema, commentPaginationSchema, MAX_COMMENT_LENGTH, MAX_THREAD_DEPTH } from "@/schemas/comment.schema";

describe("comment.schema", () => {
  describe("createCommentSchema", () => {
    it("accepts a valid body", () => {
      const result = createCommentSchema.safeParse({ body: "Hello world" });
      expect(result.success).toBe(true);
    });

    it("accepts a body with parentCommentId", () => {
      const result = createCommentSchema.safeParse({
        body: "Reply",
        parentCommentId: "550e8400-e29b-41d4-a716-446655440000",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty body", () => {
      const result = createCommentSchema.safeParse({ body: "" });
      expect(result.success).toBe(false);
    });

    it("rejects whitespace-only body", () => {
      const result = createCommentSchema.safeParse({ body: "   " });
      expect(result.success).toBe(false);
    });

    it("rejects body exceeding max length", () => {
      const result = createCommentSchema.safeParse({ body: "a".repeat(MAX_COMMENT_LENGTH + 1) });
      expect(result.success).toBe(false);
    });

    it("accepts body at exactly max length", () => {
      const result = createCommentSchema.safeParse({ body: "a".repeat(MAX_COMMENT_LENGTH) });
      expect(result.success).toBe(true);
    });

    it("rejects invalid parentCommentId", () => {
      const result = createCommentSchema.safeParse({ body: "Reply", parentCommentId: "not-a-uuid" });
      expect(result.success).toBe(false);
    });
  });

  describe("editCommentSchema", () => {
    it("accepts valid body", () => {
      expect(editCommentSchema.safeParse({ body: "Edited" }).success).toBe(true);
    });

    it("rejects empty body", () => {
      expect(editCommentSchema.safeParse({ body: "" }).success).toBe(false);
    });
  });

  describe("commentPaginationSchema", () => {
    it("defaults page and pageSize", () => {
      const result = commentPaginationSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.pageSize).toBe(20);
      }
    });

    it("coerces string numbers", () => {
      const result = commentPaginationSchema.safeParse({ page: "2", pageSize: "10" });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.pageSize).toBe(10);
      }
    });

    it("rejects page < 1", () => {
      expect(commentPaginationSchema.safeParse({ page: 0 }).success).toBe(false);
    });

    it("rejects pageSize > 50", () => {
      expect(commentPaginationSchema.safeParse({ pageSize: 51 }).success).toBe(false);
    });
  });

  describe("constants", () => {
    it("MAX_COMMENT_LENGTH is 5000", () => {
      expect(MAX_COMMENT_LENGTH).toBe(5000);
    });

    it("MAX_THREAD_DEPTH is 3", () => {
      expect(MAX_THREAD_DEPTH).toBe(3);
    });
  });
});
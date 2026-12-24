import { createCommentReportSchema } from "@/schemas/comment-report.schema";

describe("comment-report.schema", () => {
  const validReasons = [
    "unrelated_advertisement",
    "spam",
    "fraudulent_promotion",
    "harassment",
    "abuse",
    "misleading_information",
    "inappropriate_content",
    "other",
  ];

  for (const reason of validReasons) {
    it(`accepts reason: ${reason}`, () => {
      expect(createCommentReportSchema.safeParse({ reason }).success).toBe(true);
    });
  }

  it("accepts optional description", () => {
    expect(createCommentReportSchema.safeParse({ reason: "spam", description: "This is spam" }).success).toBe(true);
  });

  it("rejects description over 1000 chars", () => {
    expect(createCommentReportSchema.safeParse({ reason: "spam", description: "a".repeat(1001) }).success).toBe(false);
  });

  it("rejects invalid reason", () => {
    expect(createCommentReportSchema.safeParse({ reason: "invalid_reason" }).success).toBe(false);
  });

  it("rejects missing reason", () => {
    expect(createCommentReportSchema.safeParse({}).success).toBe(false);
  });
});
import { reactionSchema } from "@/schemas/reaction.schema";

describe("reaction.schema", () => {
  it("accepts like", () => {
    expect(reactionSchema.safeParse({ reaction: "like" }).success).toBe(true);
  });

  it("accepts dislike", () => {
    expect(reactionSchema.safeParse({ reaction: "dislike" }).success).toBe(true);
  });

  it("accepts null (removing reaction)", () => {
    expect(reactionSchema.safeParse({ reaction: null }).success).toBe(true);
  });

  it("rejects invalid reaction", () => {
    expect(reactionSchema.safeParse({ reaction: "love" }).success).toBe(false);
  });

  it("rejects undefined reaction", () => {
    expect(reactionSchema.safeParse({}).success).toBe(false);
  });
});
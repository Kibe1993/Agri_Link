import { shareSchema } from "@/schemas/share.schema";

describe("share.schema", () => {
  const validMethods = ["native", "copy_link", "whatsapp", "other"];

  for (const method of validMethods) {
    it(`accepts method: ${method}`, () => {
      expect(shareSchema.safeParse({ method }).success).toBe(true);
    });
  }

  it("accepts optional status initiated", () => {
    expect(shareSchema.safeParse({ method: "native", status: "initiated" }).success).toBe(true);
  });

  it("accepts optional status completed", () => {
    expect(shareSchema.safeParse({ method: "native", status: "completed" }).success).toBe(true);
  });

  it("rejects invalid method", () => {
    expect(shareSchema.safeParse({ method: "email" }).success).toBe(false);
  });

  it("rejects invalid status", () => {
    expect(shareSchema.safeParse({ method: "native", status: "pending" }).success).toBe(false);
  });

  it("rejects missing method", () => {
    expect(shareSchema.safeParse({}).success).toBe(false);
  });
});
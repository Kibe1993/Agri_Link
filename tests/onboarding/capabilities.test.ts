import { describe, it, expect } from "vitest";
import { getWorkflow } from "@/services/activity-workflow.service";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Scenario 12 — Capabilities not granted by onboarding (workflow-level)", () => {
  it("input_supplier activity workflow requires payment (no free commercial posting)", () => {
    const workflow = getWorkflow("advertise_inputs");
    expect(workflow.requiresPayment).toBe(true);
  });

});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Scenario 12 — Capabilities not granted by onboarding (DB-backed)",
  () => {
    it("user with input_supplier activity has no 'may publish commercial' capability", async () => {
      expect.fail("Not implemented — requires local Supabase + seeded profile_activity");
    });

    it("user can still create posts (creation not gated by capability)", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("classification + payment enforced server-side regardless of capabilities", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);
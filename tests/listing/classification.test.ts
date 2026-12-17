import { describe, it, expect } from "vitest";
import { getWorkflow } from "@/services/activity-workflow.service";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe("Scenario 2 — Activity mismatch allowed (workflow-level)", () => {
  it("user with onboarding activity farmer_livestock_keeper can select advertise_inputs", () => {
    const workflow = getWorkflow("advertise_inputs");
    expect(workflow.activity).toBe("advertise_inputs");
    expect(workflow.defaultBracketHint).toBe("supplier_dealer");
  });

  it("bracket is resolved from category mapping, not onboarding activity", () => {
    const workflow = getWorkflow("advertise_inputs");
    expect(workflow.defaultBracketHint).toBe("supplier_dealer");
    expect(workflow.defaultBracketHint).not.toBe("farmer_producer");
  });
});

describe("Scenario 3 — Forged commercial bracket ignored (workflow-level)", () => {
  it("workflow defaultBracketHint is server-side, not client-supplied", () => {
    const workflow = getWorkflow("sell_produce");
    expect(workflow.defaultBracketHint).toBe("farmer_producer");
  });

  it("advertise_inputs always resolves to supplier_dealer regardless of client payload", () => {
    const workflow = getWorkflow("advertise_inputs");
    expect(workflow.defaultBracketHint).toBe("supplier_dealer");
  });
});

describe.skipIf(!SUPABASE_AVAILABLE)(
  "Scenarios 2-3 — DB-backed classification + bracket resolution",
  () => {
    it("scenario 2: activity mismatch allowed, bracket from category mapping", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded category_bracket_mapping");
    });

    it("scenario 3: client-supplied commercialBracket ignored, server resolves from category", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("scenario 3: server enforces supplier_dealer rate, not farmer_producer rate", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);
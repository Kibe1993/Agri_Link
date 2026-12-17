import { describe, it, expect } from "vitest";
import { getAvailableActivities, getWorkflow } from "@/services/activity-workflow.service";

describe("getAvailableActivities — 8 activity registry", () => {
  it("returns exactly 8 activities", () => {
    const activities = getAvailableActivities();
    expect(activities).toHaveLength(8);
  });

  it("includes all 8 expected activities", () => {
    const activities = getAvailableActivities();
    const keys = activities.map((a) => a.activity);
    expect(keys).toEqual([
      "sell_produce",
      "sell_livestock",
      "advertise_inputs",
      "advertise_equipment",
      "offer_service",
      "publish_institutional_offering",
      "start_discussion",
      "other",
    ]);
  });

  it("every activity has required metadata fields", () => {
    const activities = getAvailableActivities();
    for (const activity of activities) {
      expect(activity.activity).toBeTruthy();
      expect(activity.label).toBeTruthy();
      expect(activity.description).toBeTruthy();
      expect(activity.icon).toBeTruthy();
      expect(typeof activity.requiresPayment).toBe("boolean");
      expect(typeof activity.requiresVerification).toBe("boolean");
      expect(typeof activity.allowsOrganisation).toBe("boolean");
      expect(Array.isArray(activity.requiredFields)).toBe(true);
      expect(Array.isArray(activity.optionalFields)).toBe(true);
      expect(Array.isArray(activity.verificationRequirements)).toBe(true);
      expect(activity.pricingImplication).toBeTruthy();
    }
  });
});

describe("getWorkflow — single activity lookup", () => {
  it("returns workflow for sell_produce", () => {
    const workflow = getWorkflow("sell_produce");
    expect(workflow.activity).toBe("sell_produce");
    expect(workflow.label).toBe("Sell Produce");
    expect(workflow.requiresPayment).toBe(true);
    expect(workflow.requiresVerification).toBe(false);
    expect(workflow.defaultBracketHint).toBe("farmer_producer");
  });

  it("returns workflow for start_discussion (free)", () => {
    const workflow = getWorkflow("start_discussion");
    expect(workflow.activity).toBe("start_discussion");
    expect(workflow.requiresPayment).toBe(false);
    expect(workflow.pricingImplication).toBe("free");
    expect(workflow.defaultBracketHint).toBeNull();
  });

  it("returns workflow for offer_service (service_provider bracket)", () => {
    const workflow = getWorkflow("offer_service");
    expect(workflow.requiresPayment).toBe(true);
    expect(workflow.requiresVerification).toBe(true);
    expect(workflow.defaultBracketHint).toBe("service_provider");
    expect(workflow.verificationRequirements).toContain("service_provider_verification");
  });

  it("returns workflow for publish_institutional_offering", () => {
    const workflow = getWorkflow("publish_institutional_offering");
    expect(workflow.requiresPayment).toBe(true);
    expect(workflow.requiresVerification).toBe(true);
    expect(workflow.allowsOrganisation).toBe(true);
    expect(workflow.defaultBracketHint).toBe("institution_financial");
  });

  it("throws for unknown activity", () => {
    expect(() => getWorkflow("unknown_activity" as never)).toThrow(/Unknown activity/);
  });
});

describe("Activity workflow — payment/verification matrix", () => {
  it("sell_produce and sell_livestock are paid without verification", () => {
    for (const activity of ["sell_produce", "sell_livestock"] as const) {
      const w = getWorkflow(activity);
      expect(w.requiresPayment).toBe(true);
      expect(w.requiresVerification).toBe(false);
      expect(w.defaultBracketHint).toBe("farmer_producer");
    }
  });

  it("advertise_inputs and advertise_equipment require business verification", () => {
    for (const activity of ["advertise_inputs", "advertise_equipment"] as const) {
      const w = getWorkflow(activity);
      expect(w.requiresPayment).toBe(true);
      expect(w.requiresVerification).toBe(true);
      expect(w.allowsOrganisation).toBe(true);
      expect(w.defaultBracketHint).toBe("supplier_dealer");
      expect(w.verificationRequirements).toContain("business_verification");
    }
  });

  it("start_discussion and other are free", () => {
    for (const activity of ["start_discussion", "other"] as const) {
      const w = getWorkflow(activity);
      expect(w.requiresPayment).toBe(false);
    }
  });
});
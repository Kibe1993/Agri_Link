/**
 * Canonical wizard step definitions — the single source for both wizards.
 *
 * Both web and mobile render these exact 6 steps in this exact order.
 * Mobile restructures from its current 4 steps to these 6 in T4.2.
 *
 * @listing-shared/step-definitions
 */
import type { StepId } from "./form-types";

export interface CanonicalStep {
  id: StepId;
  title: string;
  index: number;
}

export const CANONICAL_STEPS: readonly CanonicalStep[] = [
  { id: "category", title: "Category", index: 0 },
  { id: "details", title: "Details", index: 1 },
  { id: "pricing", title: "Pricing", index: 2 },
  { id: "location", title: "Location", index: 3 },
  { id: "media", title: "Media", index: 4 },
  { id: "review", title: "Review", index: 5 },
];
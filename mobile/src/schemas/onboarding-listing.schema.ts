import { z } from "zod";

export const marketplaceActivityEnum = z.enum([
  "sell_produce",
  "sell_livestock",
  "sell_inputs",
  "offer_services",
  "sell_equipment",
  "buy_produce",
  "other",
]);

export const participationModeEnum = z.enum(["individual", "business"]);

export const listingContextOnboardingSchema = z.object({
  activities: z.array(marketplaceActivityEnum).min(1, "Select at least one activity").max(7),
  participation_mode: participationModeEnum,
});

export type ListingContextOnboardingInput = z.infer<typeof listingContextOnboardingSchema>;
export type MarketplaceActivity = z.infer<typeof marketplaceActivityEnum>;
export type ParticipationMode = z.infer<typeof participationModeEnum>;
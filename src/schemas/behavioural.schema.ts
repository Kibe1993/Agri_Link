import { z } from "zod";

export const behaviouralEventSchema = z.object({
  eventType: z.enum([
    "search_executed",
    "filters_selected",
    "listing_viewed",
    "listing_saved",
    "seller_contacted",
    "enquiry_made",
    "negative_feedback",
    "recommendation_dismissed",
  ]),
  eventContext: z.record(z.string(), z.unknown()).optional().default({}),
  isExplicit: z.boolean().optional().default(false),
});
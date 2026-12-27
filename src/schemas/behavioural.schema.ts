import { z } from "zod";

export const behaviouralEventSchema = z.object({
  eventType: z.enum([
    "search_executed",
    "filters_selected",
    "listing_viewed",
    "listing_saved",
    "listing_unsave",
    "seller_contacted",
    "enquiry_made",
    "negative_feedback",
    "recommendation_dismissed",
    "recommendation_click",
    "saved_search_create",
    "category_explored",
    "listing_liked",
    "listing_disliked",
    "comment_posted",
    "comment_liked",
  ]),
  eventContext: z.record(z.string(), z.unknown()).optional().default({}),
  isExplicit: z.boolean().optional().default(false),
});
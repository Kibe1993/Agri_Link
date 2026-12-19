import { z } from "zod";
import { postingActivitySchema } from "@/schemas/unified-profile.schema";
import { listingConditionSchema, contactPreferencesSchema } from "@/schemas/listing.schema";

export const createPostSchema = z.object({
  activity: postingActivitySchema,
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title is too long"),
  category_id: z.string().uuid("Valid category required"),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().positive("Price must be positive").max(10_000_000, "Price exceeds maximum"),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: listingConditionSchema.default("not_applicable"),
  location_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  images: z.array(z.string().url()).max(10).optional(),
  attributes: z.record(z.string(), z.unknown()).default({}),
  contact_preferences: contactPreferencesSchema.optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
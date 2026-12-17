import { z } from "zod";
import { postingActivitySchema } from "@/schemas/unified-profile.schema";

export const createPostSchema = z.object({
  activity: postingActivitySchema,
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title is too long"),
  category_id: z.string().uuid("Valid category required"),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().min(0, "Price must be non-negative").max(100000000, "Price too high"),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().min(0).optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: z.enum(["new", "used", "refurbished"]).optional(),
  location_id: z.string().uuid().optional().nullable(),
  locality: z.string().max(200).optional().nullable(),
  images: z.array(z.string().url()).max(10).optional(),
  contact_preferences: z.record(z.string(), z.boolean()).optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
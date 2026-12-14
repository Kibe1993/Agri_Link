import { z } from "zod";

export const relationshipTypeSchema = z.enum(["directional", "bidirectional"]);

export const createRelationshipSchema = z.object({
  source_category_id: z.string().uuid(),
  target_category_id: z.string().uuid(),
  relationship_type: relationshipTypeSchema.default("bidirectional"),
  display_label: z.string().min(1).max(200).default("Related products you might need"),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const updateRelationshipSchema = z.object({
  relationship_type: relationshipTypeSchema.optional(),
  display_label: z.string().min(1).max(200).optional(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});

export const relationshipQuerySchema = z.object({
  categoryId: z.string().uuid(),
  includeInactive: z.boolean().optional().default(false),
});
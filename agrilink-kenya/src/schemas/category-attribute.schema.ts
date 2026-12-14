import { z } from "zod";

export const createAttributeSchema = z.object({
  attribute_name: z.string().min(1).max(100),
  attribute_key: z.string().min(1).max(50).regex(/^[a-z_]+$/, "Must be lowercase snake_case"),
  data_type: z.enum(["text", "number", "select", "boolean"]),
  is_required: z.boolean().default(false),
  is_filterable: z.boolean().default(false),
  options: z.array(z.string()).nullable().optional(),
  sort_order: z.number().int().min(0).default(0),
});

export const updateAttributeSchema = z.object({
  attribute_name: z.string().min(1).max(100).optional(),
  is_required: z.boolean().optional(),
  is_filterable: z.boolean().optional(),
  options: z.array(z.string()).nullable().optional(),
  sort_order: z.number().int().min(0).optional(),
});

export const attributeQuerySchema = z.object({
  filterable_only: z.coerce.boolean().optional().default(false),
});

export type CreateAttributeInput = z.infer<typeof createAttributeSchema>;
export type UpdateAttributeInput = z.infer<typeof updateAttributeSchema>;
export type AttributeQuery = z.infer<typeof attributeQuerySchema>;
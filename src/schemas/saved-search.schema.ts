import { z } from "zod";

export const savedSearchCriteriaSchema = z.object({
  query: z.string().max(200).optional(),
  category_id: z.string().uuid().optional(),
  subcategory_id: z.string().uuid().optional(),
  county: z.string().max(100).optional(),
  geo_entity_id: z.string().uuid().optional(),
  locality: z.string().max(100).optional(),
  min_price: z.number().nonnegative().optional(),
  max_price: z.number().nonnegative().optional(),
  seller_type: z.string().max(50).optional(),
  condition: z.string().max(50).optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  radius_km: z.number().positive().max(500).optional(),
  origin_lat: z.number().min(-90).max(90).optional(),
  origin_lng: z.number().min(-180).max(180).optional(),
});

export const createSavedSearchSchema = z.object({
  name: z.string().min(1).max(100),
  search_criteria: savedSearchCriteriaSchema,
  preferences: z.record(z.string(), z.unknown()).optional().default({}),
  alert_frequency: z.enum(["instant", "daily", "weekly", "disabled"]).optional().default("instant"),
});

export const updateSavedSearchSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  search_criteria: savedSearchCriteriaSchema.optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
  alert_frequency: z.enum(["instant", "daily", "weekly", "disabled"]).optional(),
  is_paused: z.boolean().optional(),
});

export const savedSearchQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  page_size: z.coerce.number().int().positive().max(50).optional().default(20),
});
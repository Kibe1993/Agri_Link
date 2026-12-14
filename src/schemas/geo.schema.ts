import { z } from "zod";

export const geoHierarchyQuerySchema = z.object({
  entity_type: z.enum(["country", "region", "county", "constituency", "sub_county", "ward", "locality"]).optional(),
  parent_id: z.string().uuid().optional(),
});

export const geoSearchSchema = z.object({
  q: z.string().min(1).max(200),
  entity_type: z.enum(["country", "region", "county", "constituency", "sub_county", "ward", "locality"]).optional(),
  limit: z.number().int().min(1).max(50).default(20),
});

export const geoEntityCreateSchema = z.object({
  entity_type: z.enum(["country", "region", "county", "constituency", "sub_county", "ward", "locality"]),
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  parent_id: z.string().uuid().optional(),
  geo_point: z.string().optional(),
  is_verified: z.boolean().default(false),
  aliases: z.array(z.string()).default([]),
  sort_order: z.number().int().min(0).default(0),
});

export const geoEntityUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/).optional(),
  parent_id: z.string().uuid().nullable().optional(),
  geo_point: z.string().nullable().optional(),
  is_verified: z.boolean().optional(),
  aliases: z.array(z.string()).optional(),
  sort_order: z.number().int().min(0).optional(),
});
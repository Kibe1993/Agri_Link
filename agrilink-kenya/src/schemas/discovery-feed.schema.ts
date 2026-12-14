import { z } from "zod";

export const feedQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  page_size: z.coerce.number().int().positive().max(50).optional().default(20),
});
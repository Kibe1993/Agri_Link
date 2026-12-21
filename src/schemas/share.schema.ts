import { z } from "zod";

export const shareSchema = z.object({
  method: z.enum(["native", "copy_link", "whatsapp", "other"]),
  status: z.enum(["initiated", "completed"]).optional(),
});

export type ShareInput = z.infer<typeof shareSchema>;
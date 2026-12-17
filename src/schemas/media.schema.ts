import { z } from "zod";
import {
  ALLOWED_MIME_TYPES,
  SIZE_LIMITS,
  ENTITY_TYPES,
  MEDIA_TYPES,
} from "@/types/media.types";

export const entityTypeSchema = z.enum(ENTITY_TYPES);
export const mediaTypeSchema = z.enum(MEDIA_TYPES);

export const entityRefSchema = z.object({
  entity_type: entityTypeSchema,
  entity_id: z.string().uuid(),
});

export const fileMetadataSchema = z.object({
  filename: z.string().min(1).max(255),
  mime_type: z.string().min(1),
  size_bytes: z.number().positive(),
  media_type: mediaTypeSchema,
  duration_seconds: z.number().int().positive().max(60).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const uploadUrlRequestSchema = z.object({
  entity: entityRefSchema,
  file: fileMetadataSchema,
}).refine(
  (data) => {
    const allowed = ALLOWED_MIME_TYPES[data.file.media_type];
    return allowed.includes(data.file.mime_type);
  },
  { message: "MIME type not allowed for this media type" },
).refine(
  (data) => {
    const limit = SIZE_LIMITS[data.file.media_type];
    return data.file.size_bytes <= limit;
  },
  { message: "File size exceeds the limit for this media type" },
);

export const confirmUploadSchema = z.object({
  entity: entityRefSchema,
  storage_path: z.string().min(1),
});

export const setPrimarySchema = z.object({
  action: z.literal("set_primary"),
});

export const reorderSchema = z.object({
  entity: entityRefSchema,
  ordered_media_ids: z.array(z.string().uuid()).min(1),
});

export type UploadUrlRequest = z.infer<typeof uploadUrlRequestSchema>;
export type ConfirmUploadRequest = z.infer<typeof confirmUploadSchema>;
export type SetPrimaryRequest = z.infer<typeof setPrimarySchema>;
export type ReorderRequest = z.infer<typeof reorderSchema>;
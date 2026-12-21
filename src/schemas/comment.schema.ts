import { z } from "zod";
import { getEnv } from "@/lib/env";

export const MAX_COMMENT_LENGTH = () => getEnv().INTERACTIVITY_MAX_COMMENT_LENGTH;
export const MAX_THREAD_DEPTH = () => getEnv().INTERACTIVITY_MAX_THREAD_DEPTH;

export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
  parentCommentId: z.string().uuid().optional(),
});

export const editCommentSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});

export const commentPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type EditCommentInput = z.infer<typeof editCommentSchema>;
export type CommentPaginationInput = z.infer<typeof commentPaginationSchema>;
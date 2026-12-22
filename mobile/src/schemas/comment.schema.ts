import { z } from "zod";

export const MAX_COMMENT_LENGTH = 5000;
export const MAX_THREAD_DEPTH = 3;

export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH),
  parentCommentId: z.string().uuid().optional(),
});

export const editCommentSchema = z.object({
  body: z.string().trim().min(1).max(MAX_COMMENT_LENGTH),
});

export const commentPaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type EditCommentInput = z.infer<typeof editCommentSchema>;
export type CommentPaginationInput = z.infer<typeof commentPaginationSchema>;
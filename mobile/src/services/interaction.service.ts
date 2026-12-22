import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { CommentDto, Paginated, ReactionState, OfferingCategory } from "@/types/interaction.types";
import { createCommentSchema, editCommentSchema, commentPaginationSchema } from "@/schemas/comment.schema";
import type { CreateCommentInput, EditCommentInput, CommentPaginationInput } from "@/schemas/comment.schema";
import { reactionSchema } from "@/schemas/reaction.schema";
import type { ReactionInput } from "@/schemas/reaction.schema";
import { createCommentReportSchema } from "@/schemas/comment-report.schema";
import type { CreateCommentReportInput } from "@/schemas/comment-report.schema";
import { shareSchema } from "@/schemas/share.schema";
import type { ShareInput } from "@/schemas/share.schema";

export async function getComments(
  category: OfferingCategory,
  offeringId: string,
  params: CommentPaginationInput = { page: 1, pageSize: 20 },
): Promise<ApiResult<Paginated<CommentDto>>> {
  const parsed = commentPaginationSchema.safeParse(params);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid pagination params",
        statusCode: 422,
      },
    };
  }
  return apiGet<Paginated<CommentDto>>(endpoints.comments(category, offeringId), parsed.data as Record<string, unknown>);
}

export async function postComment(
  category: OfferingCategory,
  offeringId: string,
  input: CreateCommentInput,
): Promise<ApiResult<CommentDto>> {
  const parsed = createCommentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid comment",
        statusCode: 422,
      },
    };
  }
  return apiPost<CommentDto>(endpoints.comments(category, offeringId), parsed.data);
}

export async function editComment(commentId: string, input: EditCommentInput): Promise<ApiResult<CommentDto>> {
  const parsed = editCommentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid comment",
        statusCode: 422,
      },
    };
  }
  return apiPatch<CommentDto>(endpoints.comment(commentId), parsed.data);
}

export async function deleteComment(commentId: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiDelete<{ deleted: boolean }>(endpoints.comment(commentId));
}

export async function getReplies(commentId: string): Promise<ApiResult<Paginated<CommentDto>>> {
  return apiGet<Paginated<CommentDto>>(endpoints.commentReplies(commentId));
}

export async function setCommentReaction(commentId: string, input: ReactionInput): Promise<ApiResult<ReactionState>> {
  const parsed = reactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid reaction",
        statusCode: 422,
      },
    };
  }
  return apiPost<ReactionState>(endpoints.commentReaction(commentId), parsed.data);
}

export async function setOfferingReaction(
  category: OfferingCategory,
  offeringId: string,
  input: ReactionInput,
): Promise<ApiResult<ReactionState>> {
  const parsed = reactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid reaction",
        statusCode: 422,
      },
    };
  }
  return apiPost<ReactionState>(endpoints.offeringReaction(category, offeringId), parsed.data);
}

export async function reportComment(commentId: string, input: CreateCommentReportInput): Promise<ApiResult<{ reported: boolean }>> {
  const parsed = createCommentReportSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid report",
        statusCode: 422,
      },
    };
  }
  return apiPost<{ reported: boolean }>(endpoints.commentReports(commentId), parsed.data);
}

export async function shareOffering(
  category: OfferingCategory,
  offeringId: string,
  input: ShareInput,
): Promise<ApiResult<{ shared: boolean }>> {
  const parsed = shareSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid share input",
        statusCode: 422,
      },
    };
  }
  return apiPost<{ shared: boolean }>(endpoints.offeringShare(category, offeringId), parsed.data);
}

export async function toggleFavorite(listingId: string): Promise<ApiResult<{ favorited: boolean }>> {
  return apiPost<{ favorited: boolean }>(endpoints.favorite(listingId), {});
}

export async function getFavorites(): Promise<ApiResult<{ items: { listing_id: string }[] }>> {
  return apiGet<{ items: { listing_id: string }[] }>(endpoints.favorites);
}

export async function removeFavorite(listingId: string): Promise<ApiResult<{ removed: boolean }>> {
  return apiDelete<{ removed: boolean }>(endpoints.favorite(listingId));
}
import { apiGet, apiPost, apiPut, apiPatch, apiDelete, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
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

/** S14: web returns {success: true}, map to {deleted: boolean} */
export async function deleteComment(commentId: string): Promise<ApiResult<{ deleted: boolean }>> {
  const result = await apiDelete<{ success?: boolean }>(endpoints.comment(commentId));
  if (!result.ok) {
    return fail(result.error ?? { code: "unknown_error", message: "Unknown error", statusCode: 0 });
  }
  return ok({ deleted: result.data?.success ?? true });
}

export async function getReplies(commentId: string): Promise<ApiResult<Paginated<CommentDto>>> {
  return apiGet<Paginated<CommentDto>>(endpoints.commentReplies(commentId));
}

/** V1: web expects PUT, not POST */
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
  return apiPut<ReactionState>(endpoints.commentReaction(commentId), parsed.data);
}

/** V2: web expects PUT, not POST */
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
  return apiPut<ReactionState>(endpoints.offeringReaction(category, offeringId), parsed.data);
}

/** Fetch the current reaction summary (like/dislike counts + own reaction) for an offering */
export async function getOfferingReactionSummary(
  category: OfferingCategory,
  offeringId: string,
): Promise<ApiResult<ReactionState>> {
  return apiGet<ReactionState>(endpoints.offeringReaction(category, offeringId));
}

/** S15: web returns {success: true}, map to {reported: boolean} */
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
  const result = await apiPost<{ success?: boolean }>(endpoints.commentReports(commentId), parsed.data);
  if (!result.ok) {
    return fail(result.error ?? { code: "unknown_error", message: "Unknown error", statusCode: 0 });
  }
  return ok({ reported: result.data?.success ?? true });
}

/** S16: web returns {success: true}, map to {shared: boolean} */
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
  const result = await apiPost<{ success?: boolean }>(endpoints.offeringShare(category, offeringId), parsed.data);
  if (!result.ok) {
    return fail(result.error ?? { code: "unknown_error", message: "Unknown error", statusCode: 0 });
  }
  return ok({ shared: result.data?.success ?? true });
}

/** V6: web has POST /favorites (collection) with {listing_id}, not POST /favorites/{id} */
export async function toggleFavorite(listingId: string): Promise<ApiResult<{ favorited: boolean }>> {
  try {
    const response = await getApiClient().post(endpoints.favorites, { listing_id: listingId });
    const body = response.data as { favorited?: boolean; is_favorited?: boolean };
    return ok({ favorited: body.favorited ?? body.is_favorited ?? true });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S4: web returns {favorites: [...]}, map to {items: [{listing_id}]} */
export async function getFavorites(): Promise<ApiResult<{ items: { listing_id: string }[] }>> {
  try {
    const response = await getApiClient().get(endpoints.favorites);
    const body = response.data as { favorites?: { listing_id?: string; id?: string }[] };
    const favorites = body.favorites ?? [];
    return ok({ items: favorites.map((f) => ({ listing_id: f.listing_id ?? f.id ?? "" })) });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S5: web returns {success: true}, map to {removed: boolean} */
export async function removeFavorite(listingId: string): Promise<ApiResult<{ removed: boolean }>> {
  const result = await apiDelete<{ success?: boolean }>(endpoints.favorite(listingId));
  if (!result.ok) {
    return fail(result.error ?? { code: "unknown_error", message: "Unknown error", statusCode: 0 });
  }
  return ok({ removed: result.data?.success ?? true });
}
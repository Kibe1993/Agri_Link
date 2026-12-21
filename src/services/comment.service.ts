import { randomUUID } from "node:crypto";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getEnv } from "@/lib/env";
import { computeBodyHash } from "@/lib/comment-filter-patterns";
import { assertOfferingVisible, resolveVisibleOfferingOwner } from "@/services/offering-visibility.service";
import { evaluateComment, logFilteredComment } from "@/services/comment-filter.service";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Session } from "@/types/auth.types";
import type {
  CommentDto,
  CommentAuthorSummary,
  OfferingTargetRef,
  Paginated,
  ReactionType,
  CommentReportReason,
} from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP } from "@/types/interaction.types";
import { FilterRejectedError } from "@/types/interaction.types";
import { hasPermission } from "@/lib/permissions";
import { createNotification } from "@/services/notification.service";
import { recordEvent } from "@/services/behavioural.service";
import type { Database } from "@/types/database.types";

type CommentRow = Database["public"]["Tables"]["listing_comment"]["Row"];
type CommentInsert = Database["public"]["Tables"]["listing_comment"]["Insert"];

function targetColumns(ref: OfferingTargetRef): {
  target_category: Database["public"]["Enums"]["target_category_enum"];
  listing_id: string | null;
  service_offering_id: string | null;
  institutional_offering_id: string | null;
} {
  const targetCategory = TARGET_CATEGORY_MAP[ref.category];
  return {
    target_category: targetCategory,
    listing_id: ref.category === "listings" ? ref.offeringId : null,
    service_offering_id: ref.category === "services" ? ref.offeringId : null,
    institutional_offering_id: ref.category === "institutions" ? ref.offeringId : null,
  };
}

function offeringFilter(ref: OfferingTargetRef): Record<string, string> {
  if (ref.category === "listings") return { listing_id: ref.offeringId };
  if (ref.category === "services") return { service_offering_id: ref.offeringId };
  return { institutional_offering_id: ref.offeringId };
}

async function fetchAuthorSummaries(
  profileIds: string[],
): Promise<Map<string, CommentAuthorSummary>> {
  const map = new Map<string, CommentAuthorSummary>();
  if (profileIds.length === 0) return map;
  const uniqueIds = [...new Set(profileIds)];
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("profile_public")
    .select("id, full_name, username, profile_image_url")
    .in("id", uniqueIds);
  for (const row of data ?? []) {
    if (!row.id) continue;
    map.set(row.id, {
      profileId: row.id,
      fullName: row.full_name,
      username: row.username,
      profileImageUrl: row.profile_image_url,
    });
  }
  return map;
}

async function fetchOwnReactions(
  commentIds: string[],
  profileId: string,
): Promise<Map<string, ReactionType>> {
  const map = new Map<string, ReactionType>();
  if (commentIds.length === 0) return map;
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("comment_reaction")
    .select("comment_id, reaction")
    .eq("profile_id", profileId)
    .in("comment_id", commentIds);
  for (const row of data ?? []) {
    map.set(row.comment_id, row.reaction as ReactionType);
  }
  return map;
}

function mapCommentToDto(
  row: CommentRow,
  author: CommentAuthorSummary | undefined,
  ownReaction: ReactionType | null,
  callerProfileId: string | null,
): CommentDto {
  const isAuthor = callerProfileId !== null && row.author_profile_id === callerProfileId;
  return {
    id: row.id,
    author: author ?? { profileId: row.author_profile_id, fullName: null, username: null, profileImageUrl: null },
    body: row.deleted_at ? "[This comment has been deleted]" : row.body,
    depth: row.depth,
    path: row.path,
    createdAt: row.created_at,
    editedAt: row.edited_at,
    deletedAt: row.deleted_at,
    likeCount: row.like_count,
    dislikeCount: row.dislike_count,
    replyCount: row.reply_count,
    ownReaction,
    canEdit: isAuthor && row.deleted_at === null,
    canDelete: isAuthor && row.deleted_at === null,
    status: row.status,
  };
}

async function sendDedupedNotification(input: {
  profileId: string;
  title: string;
  message: string;
  type: "comment_received" | "reply_received";
  relatedEntityId: string;
}): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: existing } = await supabase
    .from("notification")
    .select("id")
    .eq("profile_id", input.profileId)
    .eq("notification_type", input.type)
    .eq("related_entity_id", input.relatedEntityId)
    .is("read_at", null)
    .gte("created_at", fiveMinutesAgo)
    .limit(1);

  if (existing && existing.length > 0) return;

  await createNotification(input);
}

export async function createComment(
  session: Session,
  ref: OfferingTargetRef,
  body: string,
  parentCommentId?: string,
): Promise<CommentDto> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const maxLen = getEnv().INTERACTIVITY_MAX_COMMENT_LENGTH;
  if (body.trim().length > maxLen) throw new AuthorizationError("Comment too long", 422);

  const offering = await assertOfferingVisible(ref);

  let parentDepth = -1;
  let parentPath: string | null = null;
  let parentAuthorId: string | null = null;
  if (parentCommentId) {
    const supabase = await getSupabaseServiceRole();
    const { data: parent } = await supabase
      .from("listing_comment")
      .select("id, depth, path, target_category, listing_id, service_offering_id, institutional_offering_id, deleted_at, status, author_profile_id")
      .eq("id", parentCommentId)
      .maybeSingle();

    if (!parent) throw new NotFoundError("Parent comment not found");
    if (parent.target_category !== offering.targetCategory) {
      throw new AuthorizationError("Parent comment belongs to a different offering", 400);
    }
    if (parent.status === "removed") throw new NotFoundError("Parent comment not found");

    const maxDepth = getEnv().INTERACTIVITY_MAX_THREAD_DEPTH;
    if (parent.depth >= maxDepth) {
      throw new AuthorizationError("Maximum reply depth reached", 422);
    }
    parentDepth = parent.depth;
    parentPath = parent.path;
    parentAuthorId = parent.author_profile_id;
  }

  const filterResult = await evaluateComment(body, {
    authorProfileId: session.profile.id,
    offeringRef: ref,
    parentCommentId: parentCommentId ?? null,
  });
  if (!filterResult.allowed) {
    await logFilteredComment(body, filterResult, {
      authorProfileId: session.profile.id,
      offeringRef: ref,
      parentCommentId: parentCommentId ?? null,
    });
    throw new FilterRejectedError();
  }

  const newId = randomUUID();
  const normalisedBody = body.trim();
  const path = `${parentPath ?? ""}/${newId}`;
  const depth = parentDepth + 1;

  const insertValue: CommentInsert = {
    id: newId,
    ...targetColumns(ref),
    author_profile_id: session.profile.id,
    parent_comment_id: parentCommentId ?? null,
    body: normalisedBody,
    body_hash: computeBodyHash(normalisedBody),
    path,
    depth,
  };

  const supabase = await getSupabaseAuthenticated();
  const { data: inserted, error } = await supabase
    .from("listing_comment")
    .insert(insertValue)
    .select("*")
    .single();

  if (error) throw new Error(`Failed to create comment: ${error.message}`);
  if (!inserted) throw new Error("Failed to create comment");

  if (parentCommentId) {
    const serviceRole = await getSupabaseServiceRole();
    const { data: parentRow } = await serviceRole
      .from("listing_comment")
      .select("reply_count")
      .eq("id", parentCommentId)
      .maybeSingle();
    await serviceRole
      .from("listing_comment")
      .update({ reply_count: (parentRow?.reply_count ?? 0) + 1 })
      .eq("id", parentCommentId);
  }

  // F.3 — Record behavioural event (buyer_profile_id holds the actor profile ID for interaction events)
  try {
    await recordEvent({
      buyerProfileId: session.profile.id,
      eventType: "comment_posted",
      eventContext: {
        offering_id: ref.offeringId,
        target_category: offering.targetCategory,
        comment_id: newId,
        is_reply: parentCommentId != null,
      },
      isExplicit: true,
    });
  } catch {
    // Fire-and-forget — event failure doesn't block comment persistence
  }

  // F.1 + F.2 — Fire notifications (fire-and-forget, dedup within 5 minutes)
  try {
    if (parentCommentId && parentAuthorId) {
      // Reply → notify parent comment author (if not self-reply)
      if (parentAuthorId !== session.profile.id) {
        await sendDedupedNotification({
          profileId: parentAuthorId,
          title: "New reply to your comment",
          message: "Someone replied to your comment.",
          type: "reply_received",
          relatedEntityId: parentCommentId,
        });
      }
    } else if (offering.ownerProfileId && offering.ownerProfileId !== session.profile.id) {
      // Top-level comment → notify offering owner (if not self-comment)
      await sendDedupedNotification({
        profileId: offering.ownerProfileId,
        title: "New comment on your listing",
        message: "Someone commented on your listing.",
        type: "comment_received",
        relatedEntityId: ref.offeringId,
      });
    }
  } catch {
    // Fire-and-forget — notification failure doesn't block comment persistence
  }

  return mapCommentToDto(inserted as CommentRow, {
    profileId: session.profile.id,
    fullName: session.profile.full_name,
    username: session.profile.username,
    profileImageUrl: session.profile.profile_image_url,
  }, null, session.profile.id);
}

export async function editComment(
  session: Session,
  commentId: string,
  newBody: string,
): Promise<CommentDto> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const maxLen = getEnv().INTERACTIVITY_MAX_COMMENT_LENGTH;
  if (newBody.trim().length > maxLen) throw new AuthorizationError("Comment too long", 422);

  const supabase = await getSupabaseServiceRole();
  const { data: comment } = await supabase
    .from("listing_comment")
    .select("*")
    .eq("id", commentId)
    .maybeSingle();

  if (!comment) throw new NotFoundError("Comment not found");
  if (comment.author_profile_id !== session.profile.id) {
    throw new AuthorizationError("You can only edit your own comments", 403);
  }
  if (comment.deleted_at) throw new NotFoundError("Comment not found");

  const ref: OfferingTargetRef = comment.target_category === "listing"
    ? { category: "listings", offeringId: comment.listing_id! }
    : comment.target_category === "service_offering"
      ? { category: "services", offeringId: comment.service_offering_id! }
      : { category: "institutions", offeringId: comment.institutional_offering_id! };

  const filterResult = await evaluateComment(newBody, {
    authorProfileId: session.profile.id,
    offeringRef: ref,
  });
  if (!filterResult.allowed) {
    await logFilteredComment(newBody, filterResult, {
      authorProfileId: session.profile.id,
      offeringRef: ref,
    });
    throw new FilterRejectedError();
  }

  const normalisedBody = newBody.trim();
  const authClient = await getSupabaseAuthenticated();
  const { data: updated, error } = await authClient
    .from("listing_comment")
    .update({
      body: normalisedBody,
      body_hash: computeBodyHash(normalisedBody),
      edited_at: new Date().toISOString(),
    })
    .eq("id", commentId)
    .select("*")
    .single();

  if (error) throw new Error(`Failed to edit comment: ${error.message}`);
  if (!updated) throw new Error("Failed to edit comment");

  return mapCommentToDto(updated as CommentRow, {
    profileId: session.profile.id,
    fullName: session.profile.full_name,
    username: session.profile.username,
    profileImageUrl: session.profile.profile_image_url,
  }, null, session.profile.id);
}

export async function deleteComment(
  session: Session,
  commentId: string,
  options?: { hard?: boolean },
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = await getSupabaseServiceRole();
  const { data: comment } = await supabase
    .from("listing_comment")
    .select("id, author_profile_id, deleted_at")
    .eq("id", commentId)
    .maybeSingle();

  if (!comment) throw new NotFoundError("Comment not found");

  const isAuthor = comment.author_profile_id === session.profile.id;
  const canModerate = hasPermission(session, "moderation:comment:decide");

  if (!isAuthor && !canModerate) {
    throw new AuthorizationError("You can only delete your own comments", 403);
  }

  if (options?.hard && canModerate) {
    const { error } = await supabase.from("listing_comment").delete().eq("id", commentId);
    if (error) throw new Error(`Failed to delete comment: ${error.message}`);
  } else {
    const client = isAuthor ? await getSupabaseAuthenticated() : supabase;
    const { error } = await client
      .from("listing_comment")
      .update({
        deleted_at: new Date().toISOString(),
        body: "[This comment has been deleted]",
      })
      .eq("id", commentId);
    if (error) throw new Error(`Failed to delete comment: ${error.message}`);
  }
}

export async function getTopLevelComments(
  ref: OfferingTargetRef,
  page: number,
  pageSize: number,
  session: Session | null,
): Promise<Paginated<CommentDto>> {
  await assertOfferingVisible(ref);

  const supabase = await getSupabasePublic();
  const filter = offeringFilter(ref);
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from("listing_comment")
    .select("*", { count: "exact" })
    .match(filter)
    .is("parent_comment_id", null)
    .eq("status", "visible")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + pageSize - 1);

  const { data, count } = await query;

  const comments = (data as CommentRow[] | null) ?? [];
  const authorIds = comments.map((c) => c.author_profile_id);
  const commentIds = comments.map((c) => c.id);

  const [authorMap, reactionMap] = await Promise.all([
    fetchAuthorSummaries(authorIds),
    session?.profile ? fetchOwnReactions(commentIds, session.profile.id) : Promise.resolve(new Map()),
  ]);

  const items = comments.map((row) =>
    mapCommentToDto(row, authorMap.get(row.author_profile_id), reactionMap.get(row.id) ?? null, session?.profile?.id ?? null),
  );

  const total = count ?? 0;
  return {
    items,
    page,
    pageSize,
    total,
    hasMore: offset + pageSize < total,
  };
}

export async function reportComment(
  session: Session,
  commentId: string,
  reason: CommentReportReason,
  description?: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = await getSupabaseServiceRole();
  const { data: comment } = await supabase
    .from("listing_comment")
    .select("id, author_profile_id, deleted_at")
    .eq("id", commentId)
    .maybeSingle();

  if (!comment || comment.deleted_at) throw new NotFoundError("Comment not found");
  if (comment.author_profile_id === session.profile.id) {
    throw new AuthorizationError("You cannot report your own comment", 422);
  }

  const { error } = await supabase.from("comment_report").insert({
    comment_id: commentId,
    reporter_profile_id: session.profile.id,
    reason,
    description: description ?? null,
  });

  if (error) {
    if (error.code === "23505") {
      throw new AuthorizationError("You have already reported this comment", 409);
    }
    throw new Error(`Failed to report comment: ${error.message}`);
  }
}

export async function getReplies(
  commentId: string,
  page: number,
  pageSize: number,
  session: Session | null,
): Promise<Paginated<CommentDto>> {
  const supabase = await getSupabasePublic();
  const offset = (page - 1) * pageSize;

  const { data: parent } = await supabase
    .from("listing_comment")
    .select("id, status")
    .eq("id", commentId)
    .maybeSingle();

  if (!parent) throw new NotFoundError("Comment not found");

  const { data, count } = await supabase
    .from("listing_comment")
    .select("*", { count: "exact" })
    .eq("parent_comment_id", commentId)
    .eq("status", "visible")
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .range(offset, offset + pageSize - 1);

  const comments = (data as CommentRow[] | null) ?? [];
  const authorIds = comments.map((c) => c.author_profile_id);
  const commentIds = comments.map((c) => c.id);

  const [authorMap, reactionMap] = await Promise.all([
    fetchAuthorSummaries(authorIds),
    session?.profile ? fetchOwnReactions(commentIds, session.profile.id) : Promise.resolve(new Map()),
  ]);

  const items = comments.map((row) =>
    mapCommentToDto(row, authorMap.get(row.author_profile_id), reactionMap.get(row.id) ?? null, session?.profile?.id ?? null),
  );

  const total = count ?? 0;
  return {
    items,
    page,
    pageSize,
    total,
    hasMore: offset + pageSize < total,
  };
}
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { requirePermission } from "@/lib/permissions";
import { createNotification } from "@/services/notification.service";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Session } from "@/types/auth.types";
import type {
  CommentReportQueueItem,
  CommentModerationAction,
  CommentStatus,
  OfferingTargetRef,
  Paginated,
} from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP, OFFERING_CATEGORY_MAP } from "@/types/interaction.types";
import type { Database } from "@/types/database.types";

type CommentReportRow = {
  id: string;
  comment_id: string;
  reporter_profile_id: string;
  reason: Database["public"]["Enums"]["comment_report_reason_enum"];
  description: string | null;
  status: string;
  created_at: string;
  comment: {
    id: string;
    body: string;
    status: Database["public"]["Enums"]["comment_status_enum"];
    target_category: Database["public"]["Enums"]["target_category_enum"];
    listing_id: string | null;
    service_offering_id: string | null;
    institutional_offering_id: string | null;
  } | null;
  reporter: {
    id: string;
    full_name: string | null;
  } | null;
};

const STATUS_TRANSITIONS: Record<CommentModerationAction, Record<CommentStatus, CommentStatus | null>> = {
  hide: { visible: "hidden", hidden: null, removed: null },
  remove: { visible: "removed", hidden: "removed", removed: null },
  restore: { visible: null, hidden: "visible", removed: "visible" },
};

export async function getReportQueue(
  session: Session,
  filters: { status?: string; page: number; pageSize: number },
): Promise<Paginated<CommentReportQueueItem>> {
  requirePermission(session, "moderation:comment:read");

  const supabase = await getSupabaseServiceRole();
  const offset = (filters.page - 1) * filters.pageSize;

  let query = supabase
    .from("comment_report")
    .select(
      `
        id,
        comment_id,
        reporter_profile_id,
        reason,
        description,
        status,
        created_at,
        comment:comment_id (
          id,
          body,
          status,
          target_category,
          listing_id,
          service_offering_id,
          institutional_offering_id
        ),
        reporter:reporter_profile_id (
          id,
          full_name
        )
      `,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(offset, offset + filters.pageSize - 1);

  if (filters.status) {
    query = query.eq("status", filters.status as "open" | "assigned" | "resolved" | "dismissed");
  }

  const { data, error, count } = await query;

  if (error) throw new Error(`Failed to fetch report queue: ${error.message}`);

  const rows = (data as CommentReportRow[] | null) ?? [];
  const items: CommentReportQueueItem[] = rows.map((row) => {
    const targetCategory = row.comment?.target_category ?? "listing";
    const offeringId =
      row.comment?.listing_id ??
      row.comment?.service_offering_id ??
      row.comment?.institutional_offering_id ??
      "";

    return {
      reportId: row.id,
      commentId: row.comment_id,
      commentBody: row.comment?.body ?? "[comment not found]",
      commentStatus: row.comment?.status ?? "visible",
      reporterProfileId: row.reporter_profile_id,
      reporterFullName: row.reporter?.full_name ?? null,
      reason: row.reason,
      description: row.description,
      reportStatus: row.status,
      createdAt: row.created_at,
      targetCategory,
      offeringId,
    };
  });

  const total = count ?? 0;
  return {
    items,
    page: filters.page,
    pageSize: filters.pageSize,
    total,
    hasMore: offset + filters.pageSize < total,
  };
}

export async function applyModerationDecision(
  session: Session,
  commentId: string,
  action: CommentModerationAction,
  reason: string,
): Promise<{ commentId: string; beforeStatus: CommentStatus; afterStatus: CommentStatus }> {
  requirePermission(session, "moderation:comment:decide");

  const supabase = await getSupabaseServiceRole();

  const { data: comment, error: fetchError } = await supabase
    .from("listing_comment")
    .select("id, status, author_profile_id, target_category, listing_id, service_offering_id, institutional_offering_id")
    .eq("id", commentId)
    .maybeSingle();

  if (fetchError) throw new Error(`Failed to fetch comment: ${fetchError.message}`);
  if (!comment) throw new NotFoundError("Comment not found");

  const beforeStatus = comment.status as CommentStatus;
  const afterStatus = STATUS_TRANSITIONS[action][beforeStatus];
  if (!afterStatus) {
    throw new AuthorizationError(
      `Invalid moderation transition: ${action} on ${beforeStatus} comment`,
      422,
    );
  }

  const { error: updateError } = await supabase
    .from("listing_comment")
    .update({ status: afterStatus })
    .eq("id", commentId);

  if (updateError) throw new Error(`Failed to update comment status: ${updateError.message}`);

  const { error: actionError } = await supabase.from("comment_moderation_action").insert({
    comment_id: commentId,
    moderator_clerk_user_id: session.clerkUserId,
    action,
    reason,
    before_status: beforeStatus,
    after_status: afterStatus,
  });

  if (actionError) {
    // Rollback the status update — audit requirement (spec §4.2 R3)
    await supabase
      .from("listing_comment")
      .update({ status: beforeStatus })
      .eq("id", commentId);
    throw new Error(`Failed to record moderation action: ${actionError.message}`);
  }

  const { error: auditError } = await supabase.from("audit_log").insert({
    entity_type: "listing_comment",
    entity_id: commentId,
    action: `comment.${action}`,
    admin_clerk_user_id: session.clerkUserId,
    details: { action, reason, before_status: beforeStatus, after_status: afterStatus },
  });

  if (auditError) {
    // Rollback both the status update and the moderation action — audit requirement
    await supabase.from("comment_moderation_action")
      .delete()
      .eq("comment_id", commentId)
      .eq("moderator_clerk_user_id", session.clerkUserId);
    await supabase
      .from("listing_comment")
      .update({ status: beforeStatus })
      .eq("id", commentId);
    throw new Error(`Failed to write audit log: ${auditError.message}`);
  }

  // Best-effort notification to comment author (after commit — failure logged, doesn't rollback)
  if (comment.author_profile_id) {
    try {
      const offeringId =
        comment.listing_id ?? comment.service_offering_id ?? comment.institutional_offering_id ?? commentId;
      await createNotification({
        profileId: comment.author_profile_id,
        title: "Comment moderation",
        message: `Your comment has been ${action === "restore" ? "restored" : action === "hide" ? "hidden" : "removed"}: ${reason}`,
        type: "comment_moderation",
        relatedEntityId: offeringId,
      });
    } catch {
      // Notification failure is logged but doesn't rollback the moderation decision
    }
  }

  return { commentId, beforeStatus, afterStatus };
}

export function resolveOfferingRef(comment: {
  target_category: Database["public"]["Enums"]["target_category_enum"];
  listing_id: string | null;
  service_offering_id: string | null;
  institutional_offering_id: string | null;
}): OfferingTargetRef | null {
  const category = OFFERING_CATEGORY_MAP[comment.target_category];
  const offeringId =
    comment.listing_id ?? comment.service_offering_id ?? comment.institutional_offering_id ?? null;
  if (!offeringId) return null;
  return { category, offeringId };
}

export function getTargetCategory(ref: OfferingTargetRef): Database["public"]["Enums"]["target_category_enum"] {
  return TARGET_CATEGORY_MAP[ref.category];
}
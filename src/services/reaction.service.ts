import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabasePublic } from "@/lib/supabase/public";
import { assertOfferingVisible } from "@/services/offering-visibility.service";
import { recordEvent } from "@/services/behavioural.service";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Session } from "@/types/auth.types";
import type { OfferingTargetRef, ReactionType, ReactionState } from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP } from "@/types/interaction.types";

type RpcReactionResult = {
  reaction: string | null;
  like_count: number;
  dislike_count: number;
};

export async function setListingReaction(
  session: Session,
  ref: OfferingTargetRef,
  reaction: ReactionType | null,
): Promise<ReactionState> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const offering = await assertOfferingVisible(ref);

  const supabase = await getSupabaseServiceRole();
  const targetCategory = TARGET_CATEGORY_MAP[ref.category];

  const { data, error } = await supabase.rpc("set_listing_reaction", {
    p_target_category: targetCategory,
    p_offering_id: ref.offeringId,
    p_profile_id: session.profile.id,
    p_reaction: reaction,
  });

  if (error) throw new Error(`Failed to set reaction: ${error.message}`);

  // F.3 — Record behavioural event (buyer_profile_id holds the actor profile ID for interaction events)
  if (reaction !== null) {
    const isSelfOwner = offering.ownerProfileId === session.profile.id;
    try {
      await recordEvent({
        buyerProfileId: session.profile.id,
        eventType: reaction === "like" ? "listing_liked" : "listing_disliked",
        eventContext: {
          offering_id: ref.offeringId,
          target_category: targetCategory,
          reaction,
        },
        isExplicit: !isSelfOwner,
      });
    } catch {
      // Fire-and-forget — event failure doesn't block the reaction
    }
  }

  const result = (data as RpcReactionResult[] | null)?.[0] ?? null;
  return {
    ownReaction: result?.reaction as ReactionType | null,
    likeCount: result?.like_count ?? 0,
    dislikeCount: result?.dislike_count ?? 0,
  };
}

export async function getListingReactionSummary(
  ref: OfferingTargetRef,
  session: Session | null,
  options?: { skipVisibilityCheck?: boolean },
): Promise<ReactionState> {
  if (!options?.skipVisibilityCheck) {
    await assertOfferingVisible(ref);
  }
  const supabase = await getSupabasePublic();


  const filter = ref.category === "listings"
    ? { listing_id: ref.offeringId }
    : ref.category === "services"
      ? { service_offering_id: ref.offeringId }
      : { institutional_offering_id: ref.offeringId };

  // Use head count queries (COUNT at DB level) instead of fetching all rows
  // and counting in JS.  Two parallel queries, zero row data transferred.
  const [likeResult, dislikeResult] = await Promise.all([
    supabase
      .from("listing_reaction")
      .select("*", { count: "exact", head: true })
      .match(filter)
      .eq("reaction", "like"),
    supabase
      .from("listing_reaction")
      .select("*", { count: "exact", head: true })
      .match(filter)
      .eq("reaction", "dislike"),
  ]);

  const likeCount = likeResult.count ?? 0;
  const dislikeCount = dislikeResult.count ?? 0;

  let ownReaction: ReactionType | null = null;
  if (session?.profile) {
    const serviceRole = await getSupabaseServiceRole();
    const { data: own } = await serviceRole
      .from("listing_reaction")
      .select("reaction")
      .match(filter)
      .eq("profile_id", session.profile.id)
      .maybeSingle();
    ownReaction = (own?.reaction as ReactionType | null) ?? null;
  }

  return { ownReaction, likeCount, dislikeCount };
}

export async function setCommentReaction(
  session: Session,
  commentId: string,
  reaction: ReactionType | null,
): Promise<ReactionState> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = await getSupabaseServiceRole();
  const { data: comment } = await supabase
    .from("listing_comment")
    .select("id, deleted_at, status")
    .eq("id", commentId)
    .maybeSingle();

  if (!comment) throw new NotFoundError("Comment not found");
  if (comment.deleted_at) throw new NotFoundError("Comment not found");

  const { data, error } = await supabase.rpc("set_comment_reaction", {
    p_comment_id: commentId,
    p_profile_id: session.profile.id,
    p_reaction: reaction,
  });

  if (error) throw new Error(`Failed to set comment reaction: ${error.message}`);

  // F.3 — Record behavioural event (buyer_profile_id holds the actor profile ID for interaction events)
  if (reaction === "like") {
    try {
      await recordEvent({
        buyerProfileId: session.profile.id,
        eventType: "comment_liked",
        eventContext: { comment_id: commentId },
        isExplicit: true,
      });
    } catch {
      // Fire-and-forget — event failure doesn't block the reaction
    }
  }

  const result = (data as RpcReactionResult[] | null)?.[0] ?? null;
  return {
    ownReaction: result?.reaction as ReactionType | null,
    likeCount: result?.like_count ?? 0,
    dislikeCount: result?.dislike_count ?? 0,
  };
}
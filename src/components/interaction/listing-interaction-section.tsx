import { getSession } from "@/services/auth.service";
import { getListingReactionSummary } from "@/services/reaction.service";
import type { OfferingTargetRef, ReactionState } from "@/types/interaction.types";
import { ReactionRow } from "./reaction-row";
import { ShareButton } from "./share-button";
import { CommentSection } from "./comment-section";
import styles from "./listing-interaction-section.module.css";

type ListingInteractionSectionProps = {
  targetRef: OfferingTargetRef;
  offeringVisible: boolean;
  slug: string;
};

export async function ListingInteractionSection({
  targetRef,
  offeringVisible,
  slug,
}: ListingInteractionSectionProps) {
  if (!offeringVisible) return null;

  const session = await getSession().catch(() => null);
  let initialReaction: ReactionState = { ownReaction: null, likeCount: 0, dislikeCount: 0 };

  try {
    // offeringVisible already verified by the parent page — skip the
    // redundant assertOfferingVisible inside getListingReactionSummary
    // which re-checks via the anon RLS client and can fail even when
    // the offering is visible (e.g. RLS blocks anon from reading
    // status/moderation_status columns on the parent table).
    initialReaction = await getListingReactionSummary(targetRef, session, {
      skipVisibilityCheck: true,
    });
  } catch {
    // If we can't fetch reactions, render with zeroed defaults
  }

  return (
    <section className={styles.section}>
      <div className={styles.toolbar}>
        <ReactionRow
          targetRef={targetRef}
          initialLikeCount={initialReaction.likeCount}
          initialDislikeCount={initialReaction.dislikeCount}
          initialOwnReaction={initialReaction.ownReaction}
        />
        <ShareButton targetRef={targetRef} slug={slug} />
      </div>
      <CommentSection targetRef={targetRef} />
    </section>
  );
}
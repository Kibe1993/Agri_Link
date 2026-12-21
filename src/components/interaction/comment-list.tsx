"use client";

import type { CommentDto, OfferingTargetRef, CommentReportReason } from "@/types/interaction.types";
import { CommentItem } from "./comment-item";
import styles from "./comment-section.module.css";

type CommentListProps = {
  comments: CommentDto[];
  targetRef: OfferingTargetRef;
  onReport?: (commentId: string, reason: CommentReportReason, description?: string) => Promise<void>;
};

export function CommentList({ comments, targetRef, onReport }: CommentListProps) {
  return (
    <div className={styles.commentList}>
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          targetRef={targetRef}
          onReport={onReport}
        />
      ))}
    </div>
  );
}
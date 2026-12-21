"use client";

import type { CommentDto, OfferingTargetRef } from "@/types/interaction.types";
import { CommentItem } from "./comment-item";
import styles from "./comment-section.module.css";

type CommentListProps = {
  comments: CommentDto[];
  targetRef: OfferingTargetRef;
};

export function CommentList({ comments, targetRef }: CommentListProps) {
  return (
    <div className={styles.commentList}>
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          targetRef={targetRef}
        />
      ))}
    </div>
  );
}
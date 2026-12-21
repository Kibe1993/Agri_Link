"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import type { CommentDto, OfferingTargetRef, CommentReportReason } from "@/types/interaction.types";
import { CommentAuthor } from "./comment-author";
import { CommentBody } from "./comment-body";
import { ReactionRow } from "./reaction-row";
import { CommentActions } from "./comment-actions";
import { ReportCommentButton } from "./report-comment-button";
import { ReplyThread } from "./reply-thread";
import styles from "./comment-item.module.css";

type CommentItemProps = {
  comment: CommentDto;
  targetRef: OfferingTargetRef;
  isOwnComment?: boolean;
  onReport?: (commentId: string, reason: CommentReportReason, description?: string) => Promise<void>;
};

export function CommentItem({ comment, targetRef, isOwnComment, onReport }: CommentItemProps) {
  const [showReplies, setShowReplies] = useState(false);

  const formattedTime = formatRelativeTime(comment.createdAt);

  return (
    <article className={styles.commentItem}>
      <CommentAuthor author={comment.author} />
      <CommentBody body={comment.body} deletedAt={comment.deletedAt} editedAt={comment.editedAt} />

      <div className={styles.commentMeta}>
        <span className={styles.timestamp}>{formattedTime}</span>
        <ReactionRow
          commentId={comment.id}
          initialLikeCount={comment.likeCount}
          initialDislikeCount={comment.dislikeCount}
          initialOwnReaction={comment.ownReaction}
        />
        {!comment.deletedAt && (
          <CommentActions comment={comment} targetRef={targetRef} />
        )}
        {!isOwnComment && !comment.deletedAt && onReport && (
          <ReportCommentButton
            commentId={comment.id}
            authorProfileId={comment.author.profileId}
            onSubmit={(reason, description) => onReport(comment.id, reason, description)}
          />
        )}
        {comment.replyCount > 0 && (
          <button
            type="button"
            className={styles.replyToggle}
            onClick={() => setShowReplies((v) => !v)}
            aria-expanded={showReplies}
          >
            <MessageCircle size={12} />
            {showReplies ? "Hide" : "Show"} {comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}
          </button>
        )}
      </div>

      {showReplies && (
        <ReplyThread
          parentCommentId={comment.id}
          targetRef={targetRef}
          depth={comment.depth}
          onReport={onReport}
        />
      )}
    </article>
  );
}

function formatRelativeTime(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
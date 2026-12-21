"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CommentDto, OfferingTargetRef, Paginated, CommentReportReason } from "@/types/interaction.types";
import { CommentItem } from "./comment-item";
import { CommentComposer } from "./comment-composer";
import { LoadMore } from "./load-more";
import styles from "./reply-thread.module.css";

type ReplyThreadProps = {
  parentCommentId: string;
  targetRef: OfferingTargetRef;
  depth: number;
  onReport?: (commentId: string, reason: CommentReportReason, description?: string) => Promise<void>;
};

const PAGE_SIZE = 10;

export function ReplyThread({ parentCommentId, targetRef, depth, onReport }: ReplyThreadProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [allReplies, setAllReplies] = useState<CommentDto[]>([]);

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["comment-replies", parentCommentId, page],
    queryFn: async () => {
      const res = await fetch(
        `/api/comments/${parentCommentId}/replies?page=${page}&pageSize=${PAGE_SIZE}`,
      );
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return (await res.json()) as Paginated<CommentDto>;
    },
  });

  if (isLoading && allReplies.length === 0) {
    return <p className={styles.loading}>Loading replies...</p>;
  }

  if (isError && allReplies.length === 0) {
    return (
      <div className={styles.errorState}>
        <span>Couldn&apos;t load replies.</span>
        <button
          type="button"
          className={styles.retryButton}
          onClick={() => queryClient.invalidateQueries({ queryKey: ["comment-replies", parentCommentId, page] })}
        >
          Retry
        </button>
      </div>
    );
  }

  const currentData = data ?? { items: [], hasMore: false, page: 1, pageSize: PAGE_SIZE, total: 0 };
  const replies = page === 1 ? currentData.items : allReplies;

  if (page > 1 && isFetching) {
    // Keep showing existing replies while loading more
  }

  return (
    <div className={styles.replyThread}>
      <div className={styles.repliesList}>
        {replies.map((reply) => (
          <CommentItem
            key={reply.id}
            comment={reply}
            targetRef={targetRef}
            onReport={onReport}
          />
        ))}
      </div>
      {currentData.hasMore && (
        <LoadMore
          onLoad={() => {
            const next = page + 1;
            setAllReplies((prev) => [...prev, ...currentData.items]);
            setPage(next);
          }}
          loading={isFetching}
        />
      )}
      <CommentComposer
        targetRef={targetRef}
        parentCommentId={parentCommentId}
        depth={depth + 1}
        placeholder="Write a reply..."
      />
    </div>
  );
}
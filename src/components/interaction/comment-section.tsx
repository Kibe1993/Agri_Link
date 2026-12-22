"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import type { CommentDto, OfferingTargetRef, Paginated } from "@/types/interaction.types";
import { CommentComposer } from "./comment-composer";
import { CommentList } from "./comment-list";
import { LoadMore } from "./load-more";
import styles from "./comment-section.module.css";

type CommentSectionProps = {
  targetRef: OfferingTargetRef;
};

const PAGE_SIZE = 20;

export function CommentSection({ targetRef }: CommentSectionProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [allComments, setAllComments] = useState<CommentDto[]>([]);
  const [showComposer, setShowComposer] = useState(false);

  const queryKey = ["comments", targetRef.category, targetRef.offeringId, page];

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey,
    queryFn: async () => {
      const res = await fetch(
        `/api/offerings/${targetRef.category}/${targetRef.offeringId}/comments?page=${page}&pageSize=${PAGE_SIZE}`,
      );
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return (await res.json()) as Paginated<CommentDto>;
    },
  });

  const currentData = data ?? { items: [], hasMore: false, page: 1, pageSize: PAGE_SIZE, total: 0 };
  const comments = page === 1 ? currentData.items : allComments;

  const handleLoadMore = () => {
    const next = page + 1;
    setAllComments((prev) => [...prev, ...currentData.items]);
    setPage(next);
  };

  const handleRetry = () => {
    queryClient.invalidateQueries({ queryKey });
  };

  return (
    <div className={styles.commentSection}>
      <div className={styles.commentSectionHeader}>
        <h3 className={styles.commentSectionTitle}>
          Comments{currentData.total > 0 ? ` (${currentData.total})` : ""}
        </h3>
        {!showComposer && (
          <button
            type="button"
            className={styles.addCommentTrigger}
            onClick={() => setShowComposer(true)}
          >
            <MessageSquare size={16} aria-hidden="true" />
            <span>Write a comment</span>
          </button>
        )}
      </div>

      {showComposer && (
        <CommentComposer
          targetRef={targetRef}
          depth={0}
          onCancel={() => setShowComposer(false)}
        />
      )}

      {isLoading && comments.length === 0 && <CommentSkeleton />}

      {isError && comments.length === 0 && (
        <div className={styles.errorState}>
          <span>Couldn&apos;t load comments.</span>
          <button type="button" className={styles.retryButton} onClick={handleRetry}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && comments.length === 0 && (
        <p className={styles.emptyState}>
          {showComposer ? "Be the first to comment." : "No comments yet. Start the discussion."}
        </p>
      )}

      {comments.length > 0 && (
        <>
          <CommentList comments={comments} targetRef={targetRef} />
          {currentData.hasMore && (
            <LoadMore onLoad={handleLoadMore} loading={isFetching} />
          )}
        </>
      )}
    </div>
  );
}

function CommentSkeleton() {
  return (
    <div className={styles.skeletonList}>
      {[0, 1, 2].map((i) => (
        <div key={i} className={styles.skeletonItem}>
          <div className={`${styles.skeletonLine} ${styles.skeletonLineShort}`} />
          <div className={`${styles.skeletonLine} ${styles.skeletonLineLong}`} />
          <div className={`${styles.skeletonLine} ${styles.skeletonLineLong}`} />
        </div>
      ))}
    </div>
  );
}
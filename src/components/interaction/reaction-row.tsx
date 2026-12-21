"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import type { OfferingTargetRef, ReactionType, ReactionState } from "@/types/interaction.types";
import { ReactionButton } from "./reaction-button";
import styles from "./reaction-row.module.css";

type ReactionRowProps = {
  targetRef?: OfferingTargetRef;
  commentId?: string;
  initialLikeCount: number;
  initialDislikeCount: number;
  initialOwnReaction: ReactionType | null;
};

export function ReactionRow({
  targetRef,
  commentId,
  initialLikeCount,
  initialDislikeCount,
  initialOwnReaction,
}: ReactionRowProps) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [dislikeCount, setDislikeCount] = useState(initialDislikeCount);
  const [ownReaction, setOwnReaction] = useState<ReactionType | null>(initialOwnReaction);
  const [pendingType, setPendingType] = useState<ReactionType | null>(null);

  const isListing = targetRef !== undefined && commentId === undefined;
  const queryKey = isListing
    ? ["listing-reaction", targetRef!.category, targetRef!.offeringId]
    : ["comment-reaction", commentId!];

  const mutation = useMutation({
    mutationFn: async (newReaction: ReactionType | null) => {
      const url = isListing
        ? `/api/offerings/${targetRef!.category}/${targetRef!.offeringId}/reaction`
        : `/api/comments/${commentId!}/reaction`;
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: newReaction }),
      });
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return (await res.json()) as ReactionState;
    },
    onMutate: (newReaction) => {
      setPendingType(newReaction);
      const prevLike = likeCount;
      const prevDislike = dislikeCount;
      const prevOwn = ownReaction;

      if (newReaction === null) {
        if (prevOwn === "like") setLikeCount((c) => c - 1);
        if (prevOwn === "dislike") setDislikeCount((c) => c - 1);
      } else if (newReaction === "like") {
        if (prevOwn === "dislike") setDislikeCount((c) => c - 1);
        if (prevOwn !== "like") setLikeCount((c) => c + 1);
      } else {
        if (prevOwn === "like") setLikeCount((c) => c - 1);
        if (prevOwn !== "dislike") setDislikeCount((c) => c + 1);
      }
      setOwnReaction(newReaction);

      return { prevLike, prevDislike, prevOwn };
    },
    onSuccess: (data) => {
      setLikeCount(data.likeCount);
      setDislikeCount(data.dislikeCount);
      setOwnReaction(data.ownReaction);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (_err, _vars, context) => {
      if (context) {
        setLikeCount(context.prevLike);
        setDislikeCount(context.prevDislike);
        setOwnReaction(context.prevOwn);
      }
    },
    onSettled: () => {
      setPendingType(null);
    },
  });

  const handleToggle = (type: ReactionType) => {
    if (!isSignedIn) {
      router.push(`/sign-in?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (mutation.isPending) return;
    const newReaction = ownReaction === type ? null : type;
    mutation.mutate(newReaction);
  };

  return (
    <div className={styles.reactionRow}>
      <ReactionButton
        type="like"
        active={ownReaction === "like"}
        count={likeCount}
        pending={pendingType === "like"}
        onToggle={() => handleToggle("like")}
      />
      <ReactionButton
        type="dislike"
        active={ownReaction === "dislike"}
        count={dislikeCount}
        pending={pendingType === "dislike"}
        onToggle={() => handleToggle("dislike")}
      />
    </div>
  );
}
"use client";

import { useState, useCallback } from "react";
import { Heart, Share2, Loader2, MessageCircle, ThumbsDown } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import styles from "./card-actions.module.css";
import { CountBadge } from "./count-badge";

type ReactionType = "like" | "dislike";

type ReactionState = {
  ownReaction: ReactionType | null;
  likeCount: number;
  dislikeCount: number;
};

type CardActionsProps = {
  listingId: string;
  listingSlug: string;
  initialIsFavorited?: boolean;
  initialOwnReaction?: ReactionType | null;
  initialCommentCount?: number;
  initialFavoriteCount?: number;
  initialDislikeCount?: number;
};

export function CardActions({
  listingId,
  listingSlug,
  initialIsFavorited = false,
  initialOwnReaction = null,
  initialCommentCount = 0,
  initialFavoriteCount = 0,
  initialDislikeCount = 0,
}: CardActionsProps) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isFavorited, setIsFavorited] = useState(initialIsFavorited);
  const [favoriteCount, setFavoriteCount] = useState(initialFavoriteCount);
  const [commentCount] = useState(initialCommentCount);
  const [isDisliked, setIsDisliked] = useState(initialOwnReaction === "dislike");
  const [dislikeCount, setDislikeCount] = useState(initialDislikeCount);
  const [error, setError] = useState(false);

  const favoriteMutation = useMutation({
    mutationFn: async (shouldSave: boolean) => {
      if (shouldSave) {
        const res = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listing_id: listingId }),
        });
        if (!res.ok) throw new Error(`Failed to save: ${res.status}`);
      } else {
        const res = await fetch(`/api/favorites/${listingId}`, { method: "DELETE" });
        if (!res.ok) throw new Error(`Failed to remove: ${res.status}`);
      }
    },
    onMutate: (shouldSave) => {
      setIsFavorited(shouldSave);
      setFavoriteCount((c) => Math.max(0, c + (shouldSave ? 1 : -1)));
      setError(false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["credit-balance"] });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["search"] });
    },
    onError: () => {
      setIsFavorited(!isFavorited);
      setFavoriteCount((c) => Math.max(0, c + (isFavorited ? -1 : 1)));
      setError(true);
      setTimeout(() => setError(false), 2000);
    },
  });

  const dislikeMutation = useMutation({
    mutationFn: async (nextReaction: ReactionType | null): Promise<ReactionState> => {
      const res = await fetch(`/api/offerings/listings/${listingId}/reaction`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reaction: nextReaction }),
      });
      if (!res.ok) throw new Error(`Failed to set reaction: ${res.status}`);
      return (await res.json()) as ReactionState;
    },
    onMutate: (nextReaction) => {
      setIsDisliked(nextReaction === "dislike");
      setDislikeCount((c) => Math.max(0, c + (nextReaction === "dislike" ? 1 : -1)));
      setError(false);
    },
    onSuccess: (data) => {
      setIsDisliked(data.ownReaction === "dislike");
      setDislikeCount(data.dislikeCount ?? 0);
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["search"] });
    },
    onError: () => {
      setIsDisliked(!isDisliked);
      setDislikeCount((c) => Math.max(0, c + (isDisliked ? -1 : 1)));
      setError(true);
      setTimeout(() => setError(false), 2000);
    },
  });

  const handleFavorite = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSignedIn) {
      router.push(`/sign-in?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (favoriteMutation.isPending) return;
    favoriteMutation.mutate(!isFavorited);
  }, [isSignedIn, router, favoriteMutation, isFavorited]);

  const handleComment = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/listings/${listingSlug}#comments`);
  }, [router, listingSlug]);

  const handleShare = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/listings/${listingSlug}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Agrilink Kenya", url });
      } catch {
        // User cancelled — no action needed
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        // Clipboard not available — no action needed
      }
    }
  }, [listingSlug]);

  const handleDislike = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSignedIn) {
      router.push(`/sign-in?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (dislikeMutation.isPending) return;
    dislikeMutation.mutate(isDisliked ? null : "dislike");
  }, [isSignedIn, router, dislikeMutation, isDisliked]);

  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={`${styles.actionBtn} ${error ? styles.error : ""}`}
        onClick={handleFavorite}
        disabled={favoriteMutation.isPending}
        aria-pressed={isFavorited}
        aria-label={isFavorited ? "Remove from saved" : "Save listing"}
      >
        {favoriteMutation.isPending ? (
          <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
        ) : (
          <Heart
            size={16}
            className={isFavorited ? styles.filled : styles.outline}
            aria-hidden="true"
            fill={isFavorited ? "currentColor" : "none"}
          />
        )}
        <CountBadge count={favoriteCount} label="Favorite count" />
      </button>
      <button
        type="button"
        className={styles.actionBtn}
        onClick={handleComment}
        aria-label="View comments"
      >
        <MessageCircle size={16} aria-hidden="true" />
        <CountBadge count={commentCount} label="Comment count" />
      </button>
      <button
        type="button"
        className={styles.actionBtn}
        onClick={handleShare}
        aria-label="Share listing"
      >
        <Share2 size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={styles.actionBtn}
        onClick={handleDislike}
        disabled={dislikeMutation.isPending}
        aria-pressed={isDisliked}
        aria-label={isDisliked ? "Remove dislike" : "Dislike listing"}
      >
        <ThumbsDown
          size={16}
          className={isDisliked ? styles.disliked : styles.outline}
          aria-hidden="true"
          fill={isDisliked ? "currentColor" : "none"}
        />
        <CountBadge count={dislikeCount} label="Dislike count" />
      </button>
    </div>
  );
}
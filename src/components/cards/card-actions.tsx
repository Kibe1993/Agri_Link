"use client";

import { useState, useCallback } from "react";
import { Heart, Share2, Loader2, MessageCircle, ThumbsDown } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import styles from "./card-actions.module.css";

type CardActionsProps = {
  listingId: string;
  listingSlug: string;
  initialIsFavorited?: boolean;
};

export function CardActions({ listingId, listingSlug, initialIsFavorited = false }: CardActionsProps) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isFavorited, setIsFavorited] = useState(initialIsFavorited);
  const [isDisliked, setIsDisliked] = useState(false);
  const [error, setError] = useState(false);

  const mutation = useMutation({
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
      setError(false);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["credit-balance"] });
    },
    onError: () => {
      setIsFavorited(!isFavorited);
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
    if (mutation.isPending) return;
    mutation.mutate(!isFavorited);
  }, [isSignedIn, router, mutation, isFavorited]);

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
    setIsDisliked((prev) => !prev);
  }, []);

  return (
    <div className={styles.actions}>
      <button
        type="button"
        className={`${styles.actionBtn} ${error ? styles.error : ""}`}
        onClick={handleFavorite}
        disabled={mutation.isPending}
        aria-pressed={isFavorited}
        aria-label={isFavorited ? "Remove from saved" : "Save listing"}
      >
        {mutation.isPending ? (
          <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
        ) : (
          <Heart
            size={16}
            className={isFavorited ? styles.filled : styles.outline}
            aria-hidden="true"
            fill={isFavorited ? "currentColor" : "none"}
          />
        )}
      </button>
      <button
        type="button"
        className={styles.actionBtn}
        onClick={handleComment}
        aria-label="View comments"
      >
        <MessageCircle size={16} aria-hidden="true" />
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
        aria-pressed={isDisliked}
        aria-label={isDisliked ? "Remove dislike" : "Dislike listing"}
      >
        <ThumbsDown
          size={16}
          className={isDisliked ? styles.disliked : styles.outline}
          aria-hidden="true"
          fill={isDisliked ? "currentColor" : "none"}
        />
      </button>
    </div>
  );
}
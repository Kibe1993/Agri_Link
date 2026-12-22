"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import styles from "./favorite-button.module.css";

type FavoriteButtonProps = {
  listingId: string;
  initialIsFavorited?: boolean;
  size?: "sm" | "md" | "lg";
  variant?: "overlay" | "inline";
  className?: string;
};

const sizeMap = {
  sm: { icon: 16, button: 32 },
  md: { icon: 20, button: 36 },
  lg: { icon: 24, button: 44 },
};

export function FavoriteButton({
  listingId,
  initialIsFavorited = false,
  size = "md",
  variant = "overlay",
  className,
}: FavoriteButtonProps) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isFavorited, setIsFavorited] = useState(initialIsFavorited);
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
        const res = await fetch(`/api/favorites/${listingId}`, {
          method: "DELETE",
        });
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

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isSignedIn) {
      router.push(`/sign-in?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (mutation.isPending) return;
    mutation.mutate(!isFavorited);
  };

  const dims = sizeMap[size];
  const iconSize = dims.icon;

  if (variant === "inline") {
    return (
      <button
        type="button"
        className={`${styles.inline} ${className ?? ""} ${error ? styles.error : ""}`}
        onClick={handleClick}
        disabled={mutation.isPending}
        aria-pressed={isFavorited}
        aria-label={isFavorited ? "Remove from saved" : "Save listing"}
      >
        {mutation.isPending ? (
          <Loader2 size={iconSize} className={styles.spinner} aria-hidden="true" />
        ) : (
          <Heart
            size={iconSize}
            className={isFavorited ? styles.filled : styles.outline}
            aria-hidden="true"
            fill={isFavorited ? "currentColor" : "none"}
          />
        )}
        <span>{isFavorited ? "Saved" : "Save"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      className={`${styles.overlay} ${className ?? ""} ${error ? styles.error : ""}`}
      onClick={handleClick}
      disabled={mutation.isPending}
      style={{ width: dims.button, height: dims.button }}
      aria-pressed={isFavorited}
      aria-label={isFavorited ? "Remove from saved" : "Save listing"}
    >
      {mutation.isPending ? (
        <Loader2 size={iconSize} className={styles.spinner} aria-hidden="true" />
      ) : (
        <Heart
          size={iconSize}
          className={isFavorited ? styles.filled : styles.outline}
          aria-hidden="true"
          fill={isFavorited ? "currentColor" : "none"}
        />
      )}
    </button>
  );
}
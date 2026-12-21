"use client";

import { ThumbsUp, ThumbsDown, Loader2 } from "lucide-react";
import type { ReactionType } from "@/types/interaction.types";
import styles from "./reaction-row.module.css";

type ReactionButtonProps = {
  type: ReactionType;
  active: boolean;
  count: number;
  disabled?: boolean;
  pending?: boolean;
  onToggle: () => void;
};

export function ReactionButton({
  type,
  active,
  count,
  disabled = false,
  pending = false,
  onToggle,
}: ReactionButtonProps) {
  const Icon = type === "like" ? ThumbsUp : ThumbsDown;
  const label = type === "like" ? "Like" : "Dislike";

  return (
    <button
      type="button"
      className={`${styles.reactionButton} ${active ? styles.reactionActive : ""}`}
      onClick={onToggle}
      disabled={disabled || pending}
      aria-pressed={active}
      aria-label={`${label} (${count})`}
    >
      {pending ? (
        <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
      ) : (
        <Icon
          size={16}
          aria-hidden="true"
          fill={active ? "currentColor" : "none"}
        />
      )}
      <span className={styles.reactionCount}>{count}</span>
    </button>
  );
}
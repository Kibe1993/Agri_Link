"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import type { OfferingTargetRef, CommentDto } from "@/types/interaction.types";
import styles from "./comment-composer.module.css";

type CommentComposerProps = {
  targetRef: OfferingTargetRef;
  parentCommentId?: string;
  depth: number;
  placeholder?: string;
  onCancel?: () => void;
};

type FormData = { body: string };

export function CommentComposer({ targetRef, parentCommentId, depth, placeholder, onCancel }: CommentComposerProps) {
  const { isSignedIn } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const maxDepth = getEnv().INTERACTIVITY_MAX_THREAD_DEPTH;
  const maxLength = getEnv().INTERACTIVITY_MAX_COMMENT_LENGTH;
  const atMaxDepth = depth >= maxDepth;

  const schema = z.object({
    body: z.string().trim().min(1).max(maxLength),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const queryKey = parentCommentId
    ? ["comment-replies", parentCommentId]
    : ["comments", targetRef.category, targetRef.offeringId];

  const mutation = useMutation({
    mutationFn: async (body: string) => {
      const url = parentCommentId
        ? `/api/comments/${parentCommentId}/replies`
        : `/api/offerings/${targetRef.category}/${targetRef.offeringId}/comments`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? `Failed: ${res.status}`);
      }
      return (await res.json()) as CommentDto;
    },
    onSuccess: () => {
      reset();
      setError(null);
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Failed to post comment");
    },
  });

  const onSubmit = handleSubmit(async (data) => {
    if (!isSignedIn) {
      router.push(`/sign-in?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    await mutation.mutateAsync(data.body);
  });

  if (atMaxDepth) {
    return <p className={styles.depthHint}>Thread depth limit reached. Replies are no longer possible here.</p>;
  }

  return (
    <form className={styles.composer} onSubmit={onSubmit}>
      <textarea
        {...register("body")}
        className={styles.textarea}
        placeholder={placeholder ?? "Write a comment..."}
        disabled={isSubmitting}
        rows={3}
        maxLength={maxLength}
        aria-invalid={errors.body != null}
      />
      {errors.body && <p className={styles.error}>{errors.body.message}</p>}
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.composerActions}>
        <span className={styles.charHint}>
          {maxLength} char max
        </span>
        <div className={styles.composerButtons}>
          {onCancel && (
            <button
              type="button"
              className={styles.cancelButton}
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className={styles.submit}
            disabled={isSubmitting || !isSignedIn}
          >
            {isSubmitting ? (
              <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
            ) : (
              <Send size={16} aria-hidden="true" />
            )}
            <span>{parentCommentId ? "Reply" : "Comment"}</span>
          </button>
        </div>
      </div>
      {!isSignedIn && (
        <p className={styles.signInHint}>Sign in to {parentCommentId ? "reply" : "comment"}</p>
      )}
    </form>
  );
}
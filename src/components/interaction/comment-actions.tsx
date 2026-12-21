"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, X, Check, Loader2 } from "lucide-react";
import { getEnv } from "@/lib/env";
import type { CommentDto, OfferingTargetRef } from "@/types/interaction.types";
import styles from "./comment-item.module.css";

type CommentActionsProps = {
  comment: CommentDto;
  targetRef: OfferingTargetRef;
};

export function CommentActions({ comment, targetRef }: CommentActionsProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editBody, setEditBody] = useState(comment.body);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const maxLength = getEnv().INTERACTIVITY_MAX_COMMENT_LENGTH;

  const editMutation = useMutation({
    mutationFn: async (body: string) => {
      const res = await fetch(`/api/comments/${comment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? `Failed: ${res.status}`);
      }
    },
    onSuccess: () => {
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["comments", targetRef.category, targetRef.offeringId] });
      queryClient.invalidateQueries({ queryKey: ["comment-replies", comment.id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/comments/${comment.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? `Failed: ${res.status}`);
      }
    },
    onSuccess: () => {
      setShowDeleteConfirm(false);
      queryClient.invalidateQueries({ queryKey: ["comments", targetRef.category, targetRef.offeringId] });
      queryClient.invalidateQueries({ queryKey: ["comment-replies", comment.id] });
    },
  });

  if (isEditing) {
    return (
      <div className={styles.inlineEditor}>
        <textarea
          className={styles.inlineTextarea}
          value={editBody}
          onChange={(e) => setEditBody(e.target.value)}
          maxLength={maxLength}
          rows={3}
        />
        <div className={styles.inlineEditorActions}>
          <button
            type="button"
            className={styles.saveButton}
            disabled={editMutation.isPending || editBody.trim().length === 0}
            onClick={() => editMutation.mutate(editBody.trim())}
          >
            {editMutation.isPending ? <Loader2 size={14} className={styles.spinner} /> : <Check size={14} />}
            Save
          </button>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => {
              setIsEditing(false);
              setEditBody(comment.body);
            }}
          >
            <X size={14} />
            Cancel
          </button>
        </div>
        {editMutation.error && (
          <p className={styles.deleteConfirmText}>{editMutation.error.message}</p>
        )}
      </div>
    );
  }

  if (showDeleteConfirm) {
    return (
      <div className={styles.deleteConfirm}>
        <span className={styles.deleteConfirmText}>Delete this comment?</span>
        <button
          type="button"
          className={styles.saveButton}
          disabled={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate()}
        >
          {deleteMutation.isPending ? <Loader2 size={14} className={styles.spinner} /> : <Check size={14} />}
          Delete
        </button>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={() => setShowDeleteConfirm(false)}
        >
          <X size={14} />
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className={styles.commentActions}>
      {comment.canEdit && (
        <button
          type="button"
          className={styles.actionButton}
          onClick={() => setIsEditing(true)}
        >
          <Pencil size={12} />
          Edit
        </button>
      )}
      {comment.canDelete && (
        <button
          type="button"
          className={`${styles.actionButton} ${styles.actionButtonDanger}`}
          onClick={() => setShowDeleteConfirm(true)}
        >
          <Trash2 size={12} />
          Delete
        </button>
      )}
    </div>
  );
}
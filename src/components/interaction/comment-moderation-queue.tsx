"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Trash2, RotateCcw, Loader2 } from "lucide-react";
import type { CommentReportQueueItem, Paginated, CommentModerationAction } from "@/types/interaction.types";
import styles from "./comment-moderation-queue.module.css";

const STATUS_TABS = ["open", "assigned", "resolved", "dismissed"] as const;
type StatusTab = (typeof STATUS_TABS)[number];

const REASON_LABELS: Record<string, string> = {
  unrelated_advertisement: "Unrelated advertisement",
  spam: "Spam",
  fraudulent_promotion: "Fraudulent promotion",
  harassment: "Harassment",
  abuse: "Abuse",
  misleading_information: "Misleading information",
  inappropriate_content: "Inappropriate content",
  other: "Other",
};

export function CommentModerationQueue() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<StatusTab | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [reasonPrompt, setReasonPrompt] = useState<{ commentId: string; action: CommentModerationAction } | null>(null);
  const [reasonText, setReasonText] = useState("");

  const queryKey = ["comment-report-queue", status, page];

  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), pageSize: "20" });
      if (status) params.set("status", status);
      const res = await fetch(`/api/admin/comments/reports?${params}`);
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      return (await res.json()) as Paginated<CommentReportQueueItem>;
    },
  });

  const decisionMutation = useMutation({
    mutationFn: async ({ commentId, action, reason }: { commentId: string; action: CommentModerationAction; reason: string }) => {
      const res = await fetch(`/api/admin/comments/${commentId}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? `Failed: ${res.status}`);
      }
    },
    onSuccess: () => {
      setReasonPrompt(null);
      setReasonText("");
      queryClient.invalidateQueries({ queryKey: ["comment-report-queue"] });
    },
  });

  const handleAction = (commentId: string, action: CommentModerationAction) => {
    setReasonPrompt({ commentId, action });
    setReasonText("");
  };

  const submitDecision = () => {
    if (!reasonPrompt || reasonText.trim().length === 0) return;
    decisionMutation.mutate({
      commentId: reasonPrompt.commentId,
      action: reasonPrompt.action,
      reason: reasonText.trim(),
    });
  };

  const queue = data ?? { items: [], page: 1, pageSize: 20, total: 0, hasMore: false };

  return (
    <div className={styles.queue}>
      <div className={styles.tabs}>
        <button
          type="button"
          className={`${styles.tab} ${status === undefined ? styles.tabActive : ""}`}
          onClick={() => { setStatus(undefined); setPage(1); }}
        >
          All
        </button>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`${styles.tab} ${status === tab ? styles.tabActive : ""}`}
            onClick={() => { setStatus(tab); setPage(1); }}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {isLoading && <p className={styles.loading}>Loading reports...</p>}
      {isError && <p className={styles.error}>Failed to load reports.</p>}

      {!isLoading && !isError && queue.items.length === 0 && (
        <p className={styles.empty}>No reports in this view.</p>
      )}

      {queue.items.length > 0 && (
        <div className={styles.table}>
          {queue.items.map((item) => (
            <div key={item.reportId} className={styles.row}>
              <div className={styles.rowMain}>
                <p className={styles.commentBody}>{item.commentBody.slice(0, 200)}</p>
                <div className={styles.rowMeta}>
                  <span className={styles.badge}>{REASON_LABELS[item.reason] ?? item.reason}</span>
                  <span className={styles.status}>{item.reportStatus}</span>
                  <span className={styles.date}>
                    {new Date(item.createdAt).toLocaleDateString("en-GB")}
                  </span>
                </div>
                {item.description && (
                  <p className={styles.description}>{item.description}</p>
                )}
              </div>
              <div className={styles.rowActions}>
                <button
                  type="button"
                  className={styles.actionButton}
                  onClick={() => handleAction(item.commentId, "hide")}
                  disabled={decisionMutation.isPending}
                  title="Hide comment"
                >
                  <EyeOff size={14} />
                </button>
                <button
                  type="button"
                  className={`${styles.actionButton} ${styles.actionDanger}`}
                  onClick={() => handleAction(item.commentId, "remove")}
                  disabled={decisionMutation.isPending}
                  title="Remove comment"
                >
                  <Trash2 size={14} />
                </button>
                <button
                  type="button"
                  className={styles.actionButton}
                  onClick={() => handleAction(item.commentId, "restore")}
                  disabled={decisionMutation.isPending}
                  title="Restore comment"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {queue.hasMore && (
        <button
          type="button"
          className={styles.loadMore}
          onClick={() => setPage((p) => p + 1)}
        >
          Load more
        </button>
      )}

      {reasonPrompt && (
        <div className={styles.reasonOverlay} onClick={() => setReasonPrompt(null)}>
          <div className={styles.reasonModal} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.reasonHeading}>
              {reasonPrompt.action === "hide" ? "Hide" : reasonPrompt.action === "remove" ? "Remove" : "Restore"} comment
            </h3>
            <textarea
              className={styles.reasonTextarea}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Reason for this action..."
              maxLength={1000}
              rows={3}
            />
            {decisionMutation.error && (
              <p className={styles.error}>{decisionMutation.error.message}</p>
            )}
            <div className={styles.reasonActions}>
              <button
                type="button"
                className={styles.confirmButton}
                onClick={submitDecision}
                disabled={decisionMutation.isPending || reasonText.trim().length === 0}
              >
                {decisionMutation.isPending ? <Loader2 size={14} className={styles.spinner} /> : null}
                Confirm
              </button>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => setReasonPrompt(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
"use client";

import { useAuth } from "@clerk/nextjs";
import type { CommentReportReason } from "@/types/interaction.types";
import { ReportCommentModal } from "./report-comment-modal";

type ReportCommentButtonProps = {
  commentId: string;
  authorProfileId: string;
  onSubmit: (reason: CommentReportReason, description?: string) => Promise<void>;
};

export function ReportCommentButton({ commentId, authorProfileId, onSubmit }: ReportCommentButtonProps) {
  const { userId } = useAuth();

  // Don't render for self-reports — the server rejects them anyway (422),
  // but hiding the button gives a better UX.
  // Note: we compare against userId via a prop from the parent that has the session profile id.
  // The parent CommentItem passes authorProfileId; we check against the current session
  // in the parent and only render this button when not the author.
  void userId;
  void authorProfileId;

  return <ReportCommentModal commentId={commentId} onSubmit={onSubmit} />;
}
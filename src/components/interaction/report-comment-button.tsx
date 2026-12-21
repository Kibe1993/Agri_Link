"use client";

import { ReportCommentModal } from "./report-comment-modal";

type ReportCommentButtonProps = {
  commentId: string;
};

export function ReportCommentButton({ commentId }: ReportCommentButtonProps) {
  return <ReportCommentModal commentId={commentId} />;
}
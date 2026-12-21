import { CommentModerationQueue } from "@/components/interaction/comment-moderation-queue";

export const dynamic = "force-dynamic";

export default function CommentReportsPage() {
  return (
    <div>
      <h1>Comment Moderation</h1>
      <CommentModerationQueue />
    </div>
  );
}
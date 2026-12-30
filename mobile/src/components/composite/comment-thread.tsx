import { StyleSheet, View, Text, Pressable, FlatList } from "react-native";
import { useState, useCallback } from "react";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Reply, AlertCircle } from "lucide-react-native";
import { useComments, usePostComment } from "@/lib/query/hooks/use-interactions";
import { CommentInput } from "@/components/listing/comment-input";
import { LoadingState, EmptyState } from "@/components/primitives/states";
import type { CommentDto, OfferingCategory } from "@/types/interaction.types";
import { MAX_THREAD_DEPTH } from "@/schemas/comment.schema";

type Props = {
  category: OfferingCategory;
  offeringId: string;
};

export function CommentThread({ category, offeringId }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const { data: commentsData, isLoading } = useComments(category, offeringId);
  const postCommentMutation = usePostComment(category, offeringId);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const handlePostComment = useCallback(
    (body: string, parentCommentId?: string) => {
      postCommentMutation.mutate(
        { body, parentCommentId },
        {
          onSuccess: () => setReplyingTo(null),
        },
      );
    },
    [postCommentMutation],
  );

  if (isLoading) {
    return <LoadingState label="Loading comments..." />;
  }

  const comments = commentsData?.items ?? [];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Comments ({commentsData?.total ?? 0})</Text>

      <CommentInput
        onSubmit={(body) => handlePostComment(body)}
        isPending={postCommentMutation.isPending}
      />

      {comments.length === 0 ? (
        <EmptyState title="No comments yet" message="Be the first to comment" />
      ) : (
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          renderItem={({ item }) => (
            <CommentItem
              comment={item}
              onReply={(parentId) => setReplyingTo(parentId)}
              onPostReply={(body, parentId) => handlePostComment(body, parentId)}
              isReplying={replyingTo === item.id}
              isPendingReply={postCommentMutation.isPending}
              category={category}
              offeringId={offeringId}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </View>
  );
}

type CommentItemProps = {
  comment: CommentDto;
  onReply: (parentId: string) => void;
  onPostReply: (body: string, parentId: string) => void;
  isReplying: boolean;
  isPendingReply: boolean;
  category: OfferingCategory;
  offeringId: string;
};

function CommentItem({ comment, onReply, onPostReply, isReplying, isPendingReply }: CommentItemProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  if (comment.status === "removed") {
    return (
      <View style={styles.removedComment}>
        <Text style={styles.removedText}>This comment was removed</Text>
      </View>
    );
  }

  const authorName = comment.author.fullName ?? comment.author.username ?? "Anonymous";
  const canReply = comment.depth < MAX_THREAD_DEPTH;
  const isHidden = comment.status === "hidden";

  return (
    <View style={styles.comment}>
      <View style={styles.commentHeader}>
        <Text style={styles.author}>{authorName}</Text>
        <Text style={styles.timestamp}>
          {new Date(comment.createdAt).toLocaleDateString("en-KE", { month: "short", day: "numeric" })}
        </Text>
      </View>

      {isHidden ? (
        <View style={styles.hiddenNotice}>
          <AlertCircle size={14} color={colors.copper} />
          <Text style={styles.hiddenText}>This comment is hidden by moderation</Text>
        </View>
      ) : (
        <Text style={styles.body}>{comment.body}</Text>
      )}

      <View style={styles.commentActions}>
        <Text style={styles.reactionCount}>{comment.likeCount} likes</Text>
        <Text style={styles.reactionCount}>{comment.dislikeCount} dislikes</Text>
        {canReply ? (
          <Pressable style={styles.replyButton} onPress={() => onReply(comment.id)}>
            <Reply size={14} color={colors.textSecondary} />
            <Text style={styles.replyText}>Reply</Text>
          </Pressable>
        ) : null}
      </View>

      {comment.replyCount > 0 ? (
        <Text style={styles.replyCountText}>{comment.replyCount} replies</Text>
      ) : null}

      {isReplying ? (
        <View style={styles.replyInput}>
          <CommentInput
            onSubmit={(body) => onPostReply(body, comment.id)}
            isPending={isPendingReply}
            placeholder="Write a reply..."
            autoFocus
          />
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[3] },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  comment: {
    gap: spacing[1],
    padding: spacing[3],
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  commentHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  author: { fontSize: typography.bodySm, fontWeight: "600", color: c.text },
  timestamp: { fontSize: typography.metadata, color: c.textSecondary },
  body: { fontSize: typography.body, color: c.text, lineHeight: typography.body * typography.lineHeightRelaxed },
  commentActions: { flexDirection: "row", gap: spacing[3], alignItems: "center", marginTop: spacing[1] },
  reactionCount: { fontSize: typography.metadata, color: c.textSecondary },
  replyButton: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
  replyText: { fontSize: typography.metadata, color: c.textSecondary, fontWeight: "600" },
  replyCountText: { fontSize: typography.metadata, color: c.textSecondary, fontStyle: "italic" },
  replyInput: { marginTop: spacing[2] },
  separator: { height: spacing[2] },
  removedComment: {
    padding: spacing[3],
    backgroundColor: c.neutralBg,
    borderRadius: radius.md,
    alignItems: "center",
  },
  removedText: { fontSize: typography.metadata, color: c.textSecondary, fontStyle: "italic" },
  hiddenNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    padding: spacing[2],
    backgroundColor: c.warningBg,
    borderRadius: radius.sm,
  },
  hiddenText: { fontSize: typography.metadata, color: c.warningText },
});
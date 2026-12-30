import { StyleSheet, View, Text, Pressable } from "react-native";
import { useState, useCallback } from "react";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ThumbsUp, ThumbsDown, MessageCircle } from "lucide-react-native";
import { useOfferingReaction } from "@/lib/query/hooks/use-interactions";
import type { OfferingCategory, ReactionType, ReactionState } from "@/types/interaction.types";

type Props = {
  category: OfferingCategory;
  offeringId: string;
  likeCount: number;
  dislikeCount: number;
  ownReaction: ReactionType | null;
  commentCount?: number;
};

export function ReactionBar({ category, offeringId, likeCount, dislikeCount, ownReaction, commentCount }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const reactionMutation = useOfferingReaction(category, offeringId);
  const [serverState, setServerState] = useState<ReactionState | null>(null);
  const [optimisticReaction, setOptimisticReaction] = useState<ReactionType | null>(null);
  const [optimisticLikes, setOptimisticLikes] = useState<number | null>(null);
  const [optimisticDislikes, setOptimisticDislikes] = useState<number | null>(null);

  const baseReaction = serverState?.ownReaction ?? ownReaction;
  const baseLikes = serverState?.likeCount ?? likeCount;
  const baseDislikes = serverState?.dislikeCount ?? dislikeCount;
  const currentReaction = optimisticReaction ?? baseReaction;
  const currentLikes = optimisticLikes ?? baseLikes;
  const currentDislikes = optimisticDislikes ?? baseDislikes;

  const handleReaction = useCallback(
    (reaction: ReactionType) => {
      const newReaction = currentReaction === reaction ? null : reaction;
      let newLikes = baseLikes;
      let newDislikes = baseDislikes;

      if (currentReaction === "like") newLikes -= 1;
      if (currentReaction === "dislike") newDislikes -= 1;
      if (newReaction === "like") newLikes += 1;
      if (newReaction === "dislike") newDislikes += 1;

      setOptimisticReaction(newReaction);
      setOptimisticLikes(newLikes);
      setOptimisticDislikes(newDislikes);

      reactionMutation.mutate(
        { reaction: newReaction },
        {
          onSuccess: (data) => {
            setServerState(data);
            setOptimisticReaction(null);
            setOptimisticLikes(null);
            setOptimisticDislikes(null);
          },
          onError: () => {
            setOptimisticReaction(null);
            setOptimisticLikes(null);
            setOptimisticDislikes(null);
          },
        },
      );
    },
    [currentReaction, baseLikes, baseDislikes, reactionMutation],
  );

  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.button, currentReaction === "like" && styles.buttonActive]}
        onPress={() => handleReaction("like")}
        disabled={reactionMutation.isPending}
      >
        <ThumbsUp size={16} color={currentReaction === "like" ? colors.citron : colors.textSecondary} />
        <Text style={[styles.count, currentReaction === "like" && styles.countActive]}>
          {currentLikes}
        </Text>
      </Pressable>

      <Pressable
        style={[styles.button, currentReaction === "dislike" && styles.buttonActive]}
        onPress={() => handleReaction("dislike")}
        disabled={reactionMutation.isPending}
      >
        <ThumbsDown size={16} color={currentReaction === "dislike" ? colors.error : colors.textSecondary} />
        <Text style={[styles.count, currentReaction === "dislike" && styles.countError]}>
          {currentDislikes}
        </Text>
      </Pressable>

      {commentCount != null ? (
        <View style={styles.button}>
          <MessageCircle size={16} color={colors.textSecondary} />
          <Text style={styles.count}>{commentCount}</Text>
        </View>
      ) : null}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: spacing[2],
    alignItems: "center",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    minHeight: 36,
  },
  buttonActive: {
    backgroundColor: c.secondaryLight,
  },
  count: { fontSize: typography.metadata, fontWeight: "600", color: c.textSecondary },
  countActive: { color: c.citron },
  countError: { color: c.error },
});
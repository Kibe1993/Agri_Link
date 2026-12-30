import { useState } from "react";
import { Text, Pressable, View, type TextLayoutEvent } from "react-native";

type TruncatedTextProps = {
  text: string;
  lineLimit?: number;
  onSeeMore: () => void;
  style?: import("react-native").TextStyle;
  seeMoreStyle?: import("react-native").TextStyle;
  wrapStyle?: import("react-native").ViewStyle;
};

/**
 * Mobile text truncation with measured overflow detection.
 *
 * Phase 1 renders the text with `numberOfLines={lineLimit}` and NO "See more"
 * affordance. `onTextLayout` fires after the native layout pass; if the
 * measured line count exceeds `lineLimit`, `isTruncated` flips true and the
 * "See more" Pressable appears. This guarantees no render flash — the
 * affordance never appears-then-disappears (spec §8.2.1 R4).
 *
 * No character-count heuristic is used (spec §8.2.1 R6 prohibition).
 */
export function TruncatedText({
  text,
  lineLimit = 2,
  onSeeMore,
  style,
  seeMoreStyle,
  wrapStyle,
}: TruncatedTextProps) {
  const [isTruncated, setIsTruncated] = useState(false);

  const handleTextLayout = (e: TextLayoutEvent) => {
    const lineCount = e.nativeEvent.lines?.length ?? 0;
    setIsTruncated(lineCount > lineLimit);
  };

  return (
    <View style={wrapStyle}>
      <Text style={style} numberOfLines={lineLimit} onTextLayout={handleTextLayout}>
        {text}
      </Text>
      {isTruncated ? (
        <Pressable onPress={onSeeMore} hitSlop={8}>
          <Text style={seeMoreStyle}>See more</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
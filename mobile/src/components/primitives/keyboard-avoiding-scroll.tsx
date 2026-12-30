import { type ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type KeyboardAvoidingViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

/**
 * KeyboardAvoidingScrollView — wraps content in a KeyboardAvoidingView
 * + ScrollView so that text inputs are always visible above the keyboard.
 *
 * On iOS, uses `behavior="padding"` with `keyboardVerticalOffset` tuned
 * for typical header heights. On Android, uses `behavior="height"` which
 * resizes the scroll view when the keyboard opens.
 *
 * Usage:
 *   <KeyboardAvoidingScrollView>
 *     <CommentInput />
 *   </KeyboardAvoidingScrollView>
 */
interface KeyboardAvoidingScrollViewProps {
  children: ReactNode;
  /** Offset for the keyboard avoidance (default: 0). */
  keyboardVerticalOffset?: number;
  /** Style for the outer KeyboardAvoidingView. */
  style?: StyleProp<ViewStyle>;
  /** Style for the inner ScrollView content container. */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Pass-through for KeyboardAvoidingView behavior override. */
  behavior?: KeyboardAvoidingViewProps["behavior"];
  /** Whether to enable scroll (default: true). */
  scrollEnabled?: boolean;
  /** Shows vertical scrollbar (default: false). */
  showsVerticalScrollIndicator?: boolean;
}

export function KeyboardAvoidingScrollView({
  children,
  keyboardVerticalOffset = 0,
  style,
  contentContainerStyle,
  behavior,
  scrollEnabled = true,
  showsVerticalScrollIndicator = false,
}: KeyboardAvoidingScrollViewProps) {
  const resolvedBehavior =
    behavior ?? (Platform.OS === "ios" ? "padding" : "height");

  return (
    <KeyboardAvoidingView
      style={[{ flex: 1 }, style]}
      behavior={resolvedBehavior}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={contentContainerStyle}
        scrollEnabled={scrollEnabled}
        showsVerticalScrollIndicator={showsVerticalScrollIndicator}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/**
 * KeyboardAvoidingWrapper — a lightweight wrapper for screens that already
 * have their own ScrollView but need keyboard avoidance around it.
 *
 * Usage:
 *   <KeyboardAvoidingWrapper>
 *     <MyScrollView />
 *   </KeyboardAvoidingWrapper>
 */
interface KeyboardAvoidingWrapperProps {
  children: ReactNode;
  keyboardVerticalOffset?: number;
  style?: StyleProp<ViewStyle>;
  behavior?: KeyboardAvoidingViewProps["behavior"];
}

export function KeyboardAvoidingWrapper({
  children,
  keyboardVerticalOffset = 0,
  style,
  behavior,
}: KeyboardAvoidingWrapperProps) {
  const resolvedBehavior =
    behavior ?? (Platform.OS === "ios" ? "padding" : "height");

  return (
    <KeyboardAvoidingView
      style={[{ flex: 1 }, style]}
      behavior={resolvedBehavior}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      {children}
    </KeyboardAvoidingView>
  );
}
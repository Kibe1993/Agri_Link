import { type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * SafeAreaScreen — wraps a screen with proper safe-area inset handling.
 *
 * Applies top inset padding (for status bar / notch) and bottom inset
 * padding (for home indicator / Android nav bar). Supports a pinned
 * `footer` that is rendered with bottom inset so buttons are never
 * hidden behind the Android navigation bar.
 *
 * Usage:
 *   <SafeAreaScreen footer={<ContactBar />}>
 *     <ScrollView>...</ScrollView>
 *   </SafeAreaScreen>
 */
interface SafeAreaScreenProps extends ViewProps {
  children: ReactNode;
  /** Pinned footer rendered at the bottom with safe-area inset applied. */
  footer?: ReactNode;
  /** Extra padding to add at the bottom (e.g. to clear a floating dock). */
  bottomInset?: number;
  /** When true, skips top inset (e.g. if a custom header handles it). */
  disableTopInset?: boolean;
  /** When true, skips bottom inset on the content area (footer handles it). */
  disableBottomInset?: boolean;
}

export function SafeAreaScreen({
  children,
  footer,
  bottomInset = 0,
  disableTopInset = false,
  disableBottomInset = false,
  style,
  ...rest
}: SafeAreaScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = disableTopInset ? 0 : insets.top;
  const bottomPadding = disableBottomInset ? 0 : insets.bottom + bottomInset;

  return (
    <View
      style={[
        { flex: 1, paddingTop: topPadding, paddingBottom: bottomPadding },
        style,
      ]}
      {...rest}
    >
      {children}
      {footer ? (
        <View style={{ paddingBottom: insets.bottom }}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/**
 * useSafeAreaBottom — returns the bottom safe-area inset.
 * Useful for positioning floating docks / pinned footers.
 */
export function useSafeAreaBottom(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom;
}

/**
 * useSafeAreaTop — returns the top safe-area inset.
 * Useful for header positioning.
 */
export function useSafeAreaTop(): number {
  const insets = useSafeAreaInsets();
  return insets.top;
}
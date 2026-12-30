import { Component, type ReactNode } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Root-level error boundary that catches render crashes (e.g. null price,
 * missing native module) and shows a recoverable fallback instead of a
 * blank screen. In development the error message is shown; in production
 * a generic message is displayed with a "Reload" button.
 *
 * Implemented as a class component (required for error boundaries) that
 * receives theme colors via a prop, wrapped by a function component that
 * reads the active theme via `useColors()`.
 */
class ErrorBoundaryClass extends Component<ErrorBoundaryProps & { colors: ColorTokens }, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps & { colors: ColorTokens }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      const styles = createStyles(this.props.colors);
      const isDev = __DEV__;
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>
            {isDev && this.state.error?.message
              ? this.state.error.message
              : "An unexpected error occurred. Try reloading the screen."}
          </Text>
          <Pressable style={styles.button} onPress={this.handleReload}>
            <Text style={styles.buttonText}>Reload</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

export function ErrorBoundary({ children }: ErrorBoundaryProps) {
  const colors = useColors();
  return <ErrorBoundaryClass colors={colors}>{children}</ErrorBoundaryClass>;
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[6],
    backgroundColor: c.ivory,
    gap: spacing[3],
  },
  title: {
    fontSize: typography.pageHeading,
    fontWeight: "700",
    color: c.text,
  },
  message: {
    fontSize: typography.body,
    color: c.textSecondary,
    textAlign: "center",
    lineHeight: typography.body * typography.lineHeightNormal,
  },
  button: {
    backgroundColor: c.primary,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderRadius: radius.pill,
  },
  buttonText: {
    fontSize: typography.body,
    fontWeight: "600",
    color: c.surface,
  },
});
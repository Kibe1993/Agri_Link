import { StyleSheet, View, Text } from "react-native";
import { colors, spacing, typography, radius } from "@/styles/tokens";

const STEP_LABELS = ["Category", "Details", "Media", "Review"];

type Props = {
  currentStep: number;
};

export function WizardProgress({ currentStep }: Props) {
  return (
    <View style={styles.container}>
      {STEP_LABELS.map((label, index) => {
        const isActive = index === currentStep;
        const isComplete = index < currentStep;
        return (
          <View key={label} style={styles.step}>
            <View
              style={[
                styles.indicator,
                isActive && styles.indicatorActive,
                isComplete && styles.indicatorComplete,
              ]}
            >
              <Text
                style={[
                  styles.indicatorText,
                  isActive && styles.indicatorTextActive,
                  isComplete && styles.indicatorTextComplete,
                ]}
              >
                {isComplete ? "✓" : index + 1}
              </Text>
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[1],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  step: { alignItems: "center", gap: spacing[1], flex: 1 },
  indicator: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  indicatorComplete: { borderColor: colors.success, backgroundColor: colors.success },
  indicatorText: { fontSize: typography.metadata, fontWeight: "700", color: colors.textSecondary },
  indicatorTextActive: { color: colors.surface },
  indicatorTextComplete: { color: colors.surface },
  label: { fontSize: typography.metadata, color: colors.textSecondary },
  labelActive: { color: colors.primary, fontWeight: "600" },
});
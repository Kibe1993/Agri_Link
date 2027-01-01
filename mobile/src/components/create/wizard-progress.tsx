import { StyleSheet, View, Text } from "react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

const STEP_LABELS = ["Category", "Details", "Pricing", "Location", "Media", "Review"];

type Props = {
  currentStep: number;
};

export function WizardProgress({ currentStep }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);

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

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[1],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  step: { alignItems: "center", gap: spacing[1], flex: 1 },
  indicator: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: c.border,
    backgroundColor: c.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorActive: { borderColor: c.primary, backgroundColor: c.primary },
  indicatorComplete: { borderColor: c.success, backgroundColor: c.success },
  indicatorText: { fontSize: typography.metadata, fontWeight: "700", color: c.textSecondary },
  indicatorTextActive: { color: c.surface },
  indicatorTextComplete: { color: c.surface },
  label: { fontSize: typography.metadata, color: c.textSecondary },
  labelActive: { color: c.primary, fontWeight: "600" },
});
import { StyleSheet, View, Text, Pressable, ScrollView } from "react-native";
import { Link, useRouter } from "expo-router";
import { colors, spacing, typography, radius, shadows } from "@/styles/tokens";
import { Sprout, Package, Wrench, Building2, ArrowRight } from "lucide-react-native";
import { useOnboardingGate } from "@/lib/clerk/onboarding-gate";
import { LoadingState } from "@/components/primitives/states";
import type { ListingType } from "@/types/category.types";

const CATEGORIES: {
  type: ListingType;
  label: string;
  description: string;
  icon: typeof Sprout;
  color: string;
}[] = [
  {
    type: "produce",
    label: "Produce",
    description: "Fresh farm produce — fruits, vegetables, grains, legumes",
    icon: Sprout,
    color: colors.success,
  },
  {
    type: "products",
    label: "Products",
    description: "Processed farm products — flour, honey, dairy, packaged goods",
    icon: Package,
    color: colors.secondary,
  },
  {
    type: "services",
    label: "Services",
    description: "Agricultural services — equipment hire, vet, extension, transport",
    icon: Wrench,
    color: colors.copper,
  },
  {
    type: "finance",
    label: "Institutions",
    description: "Financial & institutional offerings — credit, insurance, inputs",
    icon: Building2,
    color: colors.primaryDeep,
  },
];

export default function CreateScreen() {
  const router = useRouter();
  const gate = useOnboardingGate();

  if (!gate.ready) {
    return (
      <View style={styles.container}>
        <LoadingState label="Checking onboarding..." />
      </View>
    );
  }

  const handleSelect = (type: ListingType) => {
    router.push({ pathname: "/create/[step]", params: { step: "0", category: type } });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Create a Listing</Text>
      <Text style={styles.subtitle}>Choose a category to get started</Text>

      <View style={styles.categoryList}>
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <Pressable
              key={cat.type}
              style={styles.categoryCard}
              onPress={() => handleSelect(cat.type)}
            >
              <View style={[styles.categoryIcon, { backgroundColor: cat.color }]}>
                <Icon size={24} color={colors.surface} />
              </View>
              <View style={styles.categoryInfo}>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
                <Text style={styles.categoryDescription} numberOfLines={2}>
                  {cat.description}
                </Text>
              </View>
              <ArrowRight size={20} color={colors.textSecondary} />
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], gap: spacing[3] },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: colors.primary },
  subtitle: { fontSize: typography.body, color: colors.textSecondary, marginBottom: spacing[2] },
  categoryList: { gap: spacing[3] },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  categoryIcon: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryInfo: { flex: 1, gap: 2 },
  categoryLabel: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  categoryDescription: { fontSize: typography.bodySm, color: colors.textSecondary, lineHeight: typography.bodySm * typography.lineHeightNormal },
});
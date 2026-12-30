import { StyleSheet, View, Text, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing, typography, radius, shadows, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import {
  Wheat,
  Beef,
  Package,
  Tractor,
  Wrench,
  Building2,
  MessageCircle,
  MoreHorizontal,
} from "lucide-react-native";
import { useOnboardingGate } from "@/lib/clerk/onboarding-gate";
import { LoadingState } from "@/components/primitives/states";
import type { ListingType } from "@/types/category.types";

type PostingActivity =
  | "sell_produce"
  | "sell_livestock"
  | "advertise_inputs"
  | "advertise_equipment"
  | "offer_service"
  | "publish_institutional_offering"
  | "start_discussion"
  | "other";

type ActivityCard = {
  activity: PostingActivity;
  label: string;
  description: string;
  icon: typeof Wheat;
  category: ListingType;
};

const ACTIVITY_CARDS: ActivityCard[] = [
  {
    activity: "sell_produce",
    label: "Sell produce",
    description: "Sell crops, harvested produce, or agricultural products",
    icon: Wheat,
    category: "produce",
  },
  {
    activity: "sell_livestock",
    label: "Sell livestock",
    description: "Sell cattle, goats, sheep, poultry, and other livestock",
    icon: Beef,
    category: "produce",
  },
  {
    activity: "advertise_inputs",
    label: "Advertise inputs",
    description: "Fertilisers, seeds, animal feeds, pesticides",
    icon: Package,
    category: "products",
  },
  {
    activity: "advertise_equipment",
    label: "Advertise equipment",
    description: "Tractors, machinery, sprayers, and other equipment",
    icon: Tractor,
    category: "products",
  },
  {
    activity: "offer_service",
    label: "Offer service",
    description: "Veterinary, tractor hire, spraying, transport, and other services",
    icon: Wrench,
    category: "services",
  },
  {
    activity: "publish_institutional_offering",
    label: "Publish institutional offering",
    description: "Loans, SACCO programmes, or institutional offerings",
    icon: Building2,
    category: "finance",
  },
  {
    activity: "start_discussion",
    label: "Start a discussion",
    description: "Ask questions, share experiences, or discuss topics",
    icon: MessageCircle,
    category: "produce",
  },
  {
    activity: "other",
    label: "Other",
    description: "Other agricultural posting activity",
    icon: MoreHorizontal,
    category: "produce",
  },
];

export default function CreateScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const dockPadding = insets.bottom + layout.bottomNavHeight + 28;
  const gate = useOnboardingGate();

  if (!gate.ready) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LoadingState label="Checking onboarding..." />
      </View>
    );
  }

  const handleSelect = (card: ActivityCard) => {
    if (card.activity === "start_discussion") {
      Alert.alert(
        "Coming soon",
        "Discussions are not yet available on mobile. Please use the web app to start a discussion.",
        [{ text: "OK" }],
      );
      return;
    }
    router.push({
      pathname: "/create/[step]",
      params: { step: "0", category: card.category, activity: card.activity },
    });
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={[styles.content, { paddingBottom: dockPadding }]}
    >
      <Text style={styles.title}>What would you like to do?</Text>
      <Text style={styles.subtitle}>Select an activity to get started</Text>

      <View style={styles.grid}>
        {ACTIVITY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Pressable
              key={card.activity}
              style={styles.card}
              onPress={() => handleSelect(card)}
            >
              <View style={styles.cardIconWrap}>
                <Icon size={26} color={colors.citron} />
              </View>
              <Text style={styles.cardLabel}>{card.label}</Text>
              <Text style={styles.cardDescription} numberOfLines={3}>
                {card.description}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], gap: spacing[3] },
  title: {
    fontSize: typography.pageHeading,
    fontWeight: "700",
    color: c.citron,
    fontFamily: typography.fontFamily.serif,
  },
  subtitle: {
    fontSize: typography.body,
    color: c.textSecondary,
    marginBottom: spacing[2],
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[3],
  },
  card: {
    width: "48%",
    flexGrow: 1,
    padding: spacing[4],
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    gap: spacing[2],
    ...shadows.sm,
  },
  cardIconWrap: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: c.citron12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: {
    fontSize: typography.body,
    fontWeight: "700",
    color: c.text,
  },
  cardDescription: {
    fontSize: typography.metadata,
    color: c.textSecondary,
    lineHeight: typography.metadata * typography.lineHeightNormal,
  },
});
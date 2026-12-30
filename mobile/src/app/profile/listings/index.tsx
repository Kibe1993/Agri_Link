import { StyleSheet, View, Text, Pressable, FlatList, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useUser } from "@clerk/expo";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { spacing, typography, radius, shadows, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Plus, Trash2, Pencil, Package, Send } from "lucide-react-native";
import { useDeleteListing, usePublishListing } from "@/lib/query/hooks/use-listing";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";
import { PhoneNumberPrompt } from "@/components/phone-number-prompt";
import { getUserListings, unwrapMyListingsResult } from "@/services/listing.service";
import type { MyListingSummary } from "@/types/listing.types";

type StatusStyle = { bg: string; text: string; label: string };

function getStatusStyle(state: string | null, c: ColorTokens): StatusStyle {
  switch (state) {
    case "published":
      return { bg: c.successBg, text: c.successText, label: "Published" };
    case "draft":
      return { bg: c.neutralBg, text: c.neutralText, label: "Draft" };
    case "paused":
      return { bg: c.warningBg, text: c.warningText, label: "Paused" };
    case "expired":
      return { bg: c.neutralBg, text: c.neutralText, label: "Expired" };
    case "pending_review":
      return { bg: c.warningBg, text: c.warningText, label: "Pending Review" };
    case "corrections_requested":
      return { bg: c.errorBg, text: c.errorText, label: "Action Needed" };
    case "rejected":
      return { bg: c.errorBg, text: c.errorText, label: "Rejected" };
    default:
      return { bg: c.neutralBg, text: c.neutralText, label: state?.replace(/_/g, " ") ?? "Unknown" };
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-KE", { month: "short", day: "numeric", year: "numeric" });
}

export default function MyListingsScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const { user } = useUser();
  const userId = user?.id ?? null;
  const deleteMutation = useDeleteListing();
  const publishMutation = usePublishListing();
  const queryClient = useQueryClient();
  const [needsPhoneNumber, setNeedsPhoneNumber] = useState(false);
  const [phonePromptListingId, setPhonePromptListingId] = useState<string | null>(null);

  const { data: listings, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["my-listings", "me", userId],
    queryFn: async (): Promise<MyListingSummary[]> => {
      // unwrapMyListingsResult throws on every failure path (non-ok, null,
      // non-array) so useQuery enters isError and the screen renders
      // ErrorState — never EmptyState. Per spec §5.2.1/§5.2.3, the empty
      // state is reachable ONLY from a length-zero array.
      return unwrapMyListingsResult(await getUserListings());
    },
    enabled: !!userId,
  });

  const handleDelete = useCallback((id: string, title: string) => {
    Alert.alert("Delete listing", `Delete "${title}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteMutation.mutate(id, {
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: ["my-listings"] });
            },
          });
        },
      },
    ]);
  }, [deleteMutation, queryClient]);

  const handlePublish = useCallback(
    (id: string, title: string, phoneOverride?: string) => {
      Alert.alert("Publish listing", `Publish "${title}" to the marketplace?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Publish",
          onPress: () => {
            publishMutation.mutate(
              {
                id,
                input: phoneOverride ? { phone_number: phoneOverride } : undefined,
              },
              {
                onSuccess: (result) => {
                  setNeedsPhoneNumber(false);
                  setPhonePromptListingId(null);
                  if (result.status === "active") {
                    Alert.alert("Published", result.message ?? "Your listing is now live.");
                  } else if (result.status === "pending") {
                    Alert.alert(
                      "Payment required",
                      result.customerMessage ?? `Publishing fee: KES ${result.fee}`,
                      [
                        {
                          text: "Pay now",
                          onPress: () => router.push("/profile/credits"),
                        },
                        { text: "Later", style: "cancel" },
                      ],
                    );
                  }
                  queryClient.invalidateQueries({ queryKey: ["my-listings"] });
                },
                onError: (err: Error) => {
                  if (/phone number/i.test(err.message)) {
                    setNeedsPhoneNumber(true);
                    setPhonePromptListingId(id);
                  } else {
                    Alert.alert("Publish failed", err.message);
                  }
                },
              },
            );
          },
        },
      ]);
    },
    [publishMutation, queryClient, router],
  );

  if (isLoading) {
    return <View style={styles.container}><LoadingState label="Loading your listings..." /></View>;
  }
  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load" message={error?.message} onRetry={() => refetch()} />
      </View>
    );
  }

  const items = listings ?? [];

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <EmptyState title="No listings yet" message="Create your first listing to get started" />
          <Pressable
            style={styles.newButton}
            onPress={() => router.push("/(tabs)/create")}
          >
            <Plus size={18} color={colors.surface} />
            <Text style={styles.newButtonText}>New Listing</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            {needsPhoneNumber && phonePromptListingId ? (
              <View style={styles.phonePromptWrap}>
                <PhoneNumberPrompt
                  onSaved={(phoneNumber) => {
                    const target = items.find((it) => it.id === phonePromptListingId);
                    setNeedsPhoneNumber(false);
                    setPhonePromptListingId(null);
                    if (target) {
                      handlePublish(target.id, target.title, phoneNumber);
                    }
                  }}
                />
                <Pressable
                  style={styles.cancelPhoneBtn}
                  onPress={() => {
                    setNeedsPhoneNumber(false);
                    setPhonePromptListingId(null);
                  }}
                >
                  <Text style={styles.cancelPhoneText}>Cancel</Text>
                </Pressable>
              </View>
            ) : null}
            <Pressable
              style={styles.newButton}
              onPress={() => router.push("/(tabs)/create")}
            >
              <Plus size={18} color={colors.surface} />
              <Text style={styles.newButtonText}>New Listing</Text>
            </Pressable>
          </>
        }
        renderItem={({ item }) => {
          const status = getStatusStyle(item.publication_state, colors);
          return (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/listing/${item.id}`)}
              android_ripple={{ color: colors.primary10, radius: radius.md }}
            >
              <View style={styles.cardHeader}>
                <View style={styles.thumbnail}>
                  <Package size={22} color={colors.secondary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.cardPrice}>
                    KES {(item.price ?? 0).toLocaleString("en-KE", { maximumFractionDigits: 2 })}
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: status.bg }]}>
                  <Text style={[styles.statusText, { color: status.text }]}>{status.label}</Text>
                </View>
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.dateText}>Created {formatDate(item.created_at)}</Text>
                <View style={styles.actions}>
                  {item.publication_state === "draft" ? (
                    <Pressable
                      style={styles.actionButton}
                      onPress={() => handlePublish(item.id, item.title)}
                      hitSlop={8}
                    >
                      <Send size={15} color={colors.primary} />
                      <Text style={[styles.actionText, { color: colors.primary }]}>Publish</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    style={styles.actionButton}
                    onPress={() => router.push(`/profile/listings/${item.id}/edit`)}
                    hitSlop={8}
                  >
                    <Pencil size={15} color={colors.secondary} />
                    <Text style={styles.actionText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.actionButton, styles.deleteButton]}
                    onPress={() => handleDelete(item.id, item.title)}
                    hitSlop={8}
                  >
                    <Trash2 size={15} color={colors.error} />
                    <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  emptyContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing[4] },
  list: { padding: spacing[4], gap: spacing[3] },
  newButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    backgroundColor: c.primary,
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    minHeight: layout.touchTargetMin,
    marginBottom: spacing[2],
  },
  newButtonText: { fontSize: typography.bodySm, color: c.surface, fontWeight: "600" },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: spacing[4],
    gap: spacing[3],
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: c.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1, gap: spacing[1] },
  cardTitle: {
    fontSize: typography.body,
    fontWeight: "600",
    color: c.text,
    lineHeight: typography.body * typography.lineHeightTight,
  },
  cardPrice: { fontSize: typography.bodySm, color: c.primary, fontWeight: "700" },
  statusPill: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  statusText: { fontSize: typography.metadata, fontWeight: "600" },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  dateText: { fontSize: typography.metadata, color: c.textSecondary },
  actions: { flexDirection: "row", gap: spacing[3] },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
    minHeight: layout.touchTargetMin,
  },
  actionText: { fontSize: typography.metadata, color: c.secondary, fontWeight: "600" },
  deleteButton: {},
  phonePromptWrap: {
    marginBottom: spacing[3],
  },
  cancelPhoneBtn: {
    alignSelf: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    marginTop: spacing[2],
  },
  cancelPhoneText: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    fontWeight: "600",
  },
});
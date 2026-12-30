import { StyleSheet, View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useCallback } from "react";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/expo";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, BadgeCheck, Clock, XCircle } from "lucide-react-native";
import { useMyProfile } from "@/lib/query/hooks/use-profile";
import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { LoadingState, EmptyState, ErrorState } from "@/components/primitives/states";

type VerificationSubmission = {
  id: string;
  status: string;
  submission_type: string;
  created_at: string;
  reviewed_at: string | null;
  notes: string | null;
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-KE", { month: "short", day: "numeric", year: "numeric" });
}

const STATUS_ICON: Record<string, typeof BadgeCheck> = {
  approved: BadgeCheck,
  pending: Clock,
  rejected: XCircle,
};

const STATUS_COLOR: Record<string, string> = {
  approved: "success",
  pending: "warning",
  rejected: "error",
};

export default function VerificationScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUser();
  const userId = user?.id ?? null;
  const { data: profile } = useMyProfile(userId);

  const [submissions, setSubmissions] = useState<VerificationSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadSubmissions = useCallback(async (isRefresh = false) => {
    if (!profile?.username) return;
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setIsError(false);
    const result = await apiGet<{ submissions: VerificationSubmission[] }>(
      endpoints.profileVerification(profile.username),
    );
    if (result.ok && result.data) {
      setSubmissions(result.data.submissions ?? []);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
    setIsRefreshing(false);
  }, [profile?.username]);

  useState(() => { if (profile?.username) void loadSubmissions(); });

  const renderItem = useCallback(({ item }: { item: VerificationSubmission }) => {
    const Icon = STATUS_ICON[item.status] ?? Clock;
    const colorKey = STATUS_COLOR[item.status] ?? "secondary";
    const iconColor = colors[colorKey as keyof typeof colors] ?? colors.secondary;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Icon size={18} color={iconColor} />
          <Text style={styles.submissionType}>{item.submission_type.replace(/_/g, " ")}</Text>
          <Text style={[styles.statusBadge, { color: iconColor }]}>
            {item.status}
          </Text>
        </View>
        <Text style={styles.dateText}>Submitted: {formatDate(item.created_at)}</Text>
        {item.reviewed_at ? (
          <Text style={styles.dateText}>Reviewed: {formatDate(item.reviewed_at)}</Text>
        ) : null}
        {item.notes ? (
          <Text style={styles.notes}>{item.notes}</Text>
        ) : null}
      </View>
    );
  }, [colors, styles]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Verification</Text>
      </View>
      {isLoading ? (
        <LoadingState label="Loading verification status..." />
      ) : isError ? (
        <ErrorState title="Failed to load" onRetry={() => loadSubmissions()} />
      ) : submissions.length === 0 ? (
        <EmptyState
          title="Not verified"
          message="Submit verification documents to get a verified badge on your profile."
        />
      ) : (
        <FlatList
          data={submissions}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + spacing[4] }]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadSubmissions(true)}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  listContent: { padding: spacing[3], gap: spacing[2] },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[3],
    gap: spacing[2],
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  submissionType: { flex: 1, fontSize: typography.body, fontWeight: "600", color: c.text },
  statusBadge: {
    fontSize: typography.metadata,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  dateText: { fontSize: typography.metadata, color: c.textSecondary },
  notes: { fontSize: typography.bodySm, color: c.text },
});
import { createHash } from "crypto";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getEnv } from "@/lib/env";
import { logError, logInfo } from "@/lib/logger";
import { createNotification } from "@/services/notification.service";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type {
  SavedSearch,
  SavedSearchInput,
  SavedSearchMatch,
  SavedSearchWithMatchCount,
  AlertFrequency,
} from "@/types/saved-search.types";
import type { Database } from "@/types/database.types";

type SavedSearchInsert = Database["public"]["Tables"]["saved_search"]["Insert"];
type SavedSearchUpdate = Database["public"]["Tables"]["saved_search"]["Update"];

function computeCriteriaHash(criteria: Record<string, unknown>): string {
  const normalized = JSON.stringify(criteria, Object.keys(criteria).sort());
  return createHash("sha256").update(normalized).digest("hex");
}

export async function createSavedSearch(
  session: Session,
  input: SavedSearchInput,
): Promise<{ savedSearch: SavedSearch; immediateMatches: SavedSearchMatch[] }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const env = getEnv();
  const supabase = await getSupabaseAuthenticated();

  const { count } = await supabase
    .from("saved_search")
    .select("id", { count: "exact", head: true })
    .eq("buyer_profile_id", session.profile.id);

  if ((count ?? 0) >= env.SAVED_SEARCH_MAX_PER_BUYER) {
    throw new AuthorizationError(
      `Maximum ${env.SAVED_SEARCH_MAX_PER_BUYER} saved searches reached`,
      400,
    );
  }

  const criteriaHash = computeCriteriaHash(input.search_criteria);

  const insertValue: SavedSearchInsert = {
    buyer_profile_id: session.profile.id,
    name: input.name,
    search_criteria: input.search_criteria as unknown as SavedSearchInsert["search_criteria"],
    preferences: (input.preferences ?? {}) as unknown as SavedSearchInsert["preferences"],
    alert_frequency: input.alert_frequency ?? "instant",
    criteria_hash: criteriaHash,
  };

  const { data, error } = await supabase
    .from("saved_search")
    .upsert(insertValue, { onConflict: "buyer_profile_id,criteria_hash" })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create saved search: ${error?.message ?? "unknown"}`);
  }

  const savedSearch = data as SavedSearch;

  const serviceRole = await getSupabaseServiceRole();
  const { data: matchData } = await serviceRole.rpc("match_listings_for_saved_search", {
    p_saved_search_id: savedSearch.id,
  });

  const immediateMatches = (matchData as SavedSearchMatch[] | null) ?? [];

  return { savedSearch, immediateMatches };
}

export async function getSavedSearches(
  session: Session,
): Promise<SavedSearchWithMatchCount[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();

  const { data } = await supabase
    .from("saved_search")
    .select(
      `
        *,
        match_count: saved_search_match!left ( count )
      `,
    )
    .eq("buyer_profile_id", session.profile.id)
    .order("created_at", { ascending: false });

  if (!data) return [];

  // Fetch unread counts (notification_sent = false) in a single batch query
  const savedSearchIds = (data as unknown[]).map(
    (r) => (r as Record<string, unknown>).id as string,
  );
  const { data: unreadData } = await supabase
    .from("saved_search_match")
    .select("saved_search_id")
    .eq("notification_sent", false)
    .in("saved_search_id", savedSearchIds);

  const unreadCounts = new Map<string, number>();
  for (const row of (unreadData ?? []) as Array<{ saved_search_id: string }>) {
    unreadCounts.set(
      row.saved_search_id,
      (unreadCounts.get(row.saved_search_id) ?? 0) + 1,
    );
  }

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const matchCount = r.match_count as { count: number } | null;
    const id = r.id as string;
    return {
      ...(r as unknown as SavedSearch),
      match_count: matchCount?.count ?? 0,
      unread_match_count: unreadCounts.get(id) ?? 0,
    };
  });
}

export async function getSavedSearchMatches(
  session: Session,
  savedSearchId: string,
): Promise<SavedSearchMatch[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();

  const { data } = await supabase
    .from("saved_search_match")
    .select("*")
    .eq("saved_search_id", savedSearchId)
    .order("created_at", { ascending: false })
    .limit(100);

  return (data as SavedSearchMatch[] | null) ?? [];
}

export async function updateSavedSearch(
  session: Session,
  savedSearchId: string,
  updates: {
    name?: string;
    search_criteria?: Record<string, unknown>;
    preferences?: Record<string, unknown>;
    alert_frequency?: AlertFrequency;
    is_paused?: boolean;
  },
): Promise<SavedSearch> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const updateValue: SavedSearchUpdate = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined) updateValue.name = updates.name;
  if (updates.search_criteria !== undefined) {
    updateValue.search_criteria = updates.search_criteria as unknown as SavedSearchUpdate["search_criteria"];
    updateValue.criteria_hash = computeCriteriaHash(updates.search_criteria);
  }
  if (updates.preferences !== undefined) updateValue.preferences = updates.preferences as unknown as SavedSearchUpdate["preferences"];
  if (updates.alert_frequency !== undefined) updateValue.alert_frequency = updates.alert_frequency;
  if (updates.is_paused !== undefined) updateValue.is_paused = updates.is_paused;

  const { data, error } = await supabase
    .from("saved_search")
    .update(updateValue)
    .eq("id", savedSearchId)
    .eq("buyer_profile_id", session.profile.id)
    .select("*")
    .single();

  if (error || !data) throw new NotFoundError("Saved search not found");
  return data as SavedSearch;
}

export async function deleteSavedSearch(
  session: Session,
  savedSearchId: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { error } = await supabase
    .from("saved_search")
    .delete()
    .eq("id", savedSearchId)
    .eq("buyer_profile_id", session.profile.id);

  if (error) throw new Error(`Failed to delete saved search: ${error.message}`);
}

export async function pauseSavedSearch(session: Session, savedSearchId: string): Promise<SavedSearch> {
  return updateSavedSearch(session, savedSearchId, { is_paused: true });
}

export async function resumeSavedSearch(session: Session, savedSearchId: string): Promise<SavedSearch> {
  return updateSavedSearch(session, savedSearchId, { is_paused: false });
}

export async function drainMatchQueue(listingId?: string): Promise<number> {
  const supabase = await getSupabaseServiceRole();

  let queueQuery = supabase
    .from("saved_search_match_queue")
    .select("id, listing_id")
    .is("processed_at", null)
    .order("enqueued_at", { ascending: true })
    .limit(200);

  if (listingId) {
    queueQuery = queueQuery.eq("listing_id", listingId);
  }

  const { data: queueItems } = await queueQuery;

  if (!queueItems || queueItems.length === 0) {
    return 0;
  }

  let processedCount = 0;

  for (const item of queueItems as Array<{ id: string; listing_id: string }>) {
    try {
      const { data: matchCount } = await supabase.rpc("match_saved_searches_for_listing", {
        p_listing_id: item.listing_id,
      });

      const count = (matchCount as number) ?? 0;

      if (count > 0) {
        await sendMatchNotifications(item.listing_id);
      }

      await supabase
        .from("saved_search_match_queue")
        .update({ processed_at: new Date().toISOString() })
        .eq("id", item.id);

      processedCount++;
    } catch (err) {
      logError("saved_search.queue.drain_failed", {
        queue_id: item.id,
        listing_id: item.listing_id,
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  logInfo("saved_search.queue.drained", { processed: processedCount });
  return processedCount;
}

async function sendMatchNotifications(listingId: string): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const { data: matches } = await supabase
    .from("saved_search_match")
    .select(
      `
        id,
        saved_search_id,
        listing:listing_id ( id, title, slug ),
        saved_search:saved_search_id ( buyer_profile_id, alert_frequency, is_paused )
      `,
    )
    .eq("listing_id", listingId)
    .eq("notification_sent", false);

  if (!matches) return;

  // Batch fetch notification preferences for all unique buyer profile IDs
  const buyerIds = new Set(
    matches
      .map((m) => m.saved_search?.buyer_profile_id)
      .filter((id): id is string => !!id),
  );
  const { data: profilesData } = await supabase
    .from("profile")
    .select("id, notification_preferences")
    .in("id", [...buyerIds]);

  const prefsMap = new Map<string, Record<string, boolean>>();
  for (const p of (profilesData ?? []) as Array<{
    id: string;
    notification_preferences: Record<string, boolean>;
  }>) {
    prefsMap.set(p.id, p.notification_preferences);
  }

  for (const match of matches as Array<{
    id: string;
    saved_search_id: string;
    listing: { id: string; title: string; slug: string } | null;
    saved_search: { buyer_profile_id: string; alert_frequency: string; is_paused: boolean } | null;
  }>) {
    if (!match.saved_search || !match.listing) continue;
    if (match.saved_search.is_paused) continue;
    if (match.saved_search.alert_frequency === "disabled") continue;
    // Only send instant notifications now; daily/weekly handled by digest cron
    if (match.saved_search.alert_frequency !== "instant") continue;

    try {
      const prefs = prefsMap.get(match.saved_search.buyer_profile_id);
      if (prefs && prefs.saved_search_match === false) continue;

      await createNotification({
        profileId: match.saved_search.buyer_profile_id,
        title: "New listing matches your saved search",
        message: `"${match.listing.title}" matches one of your saved searches.`,
        type: "saved_search_match",
        relatedEntityId: match.listing.id,
      });

      await supabase
        .from("saved_search_match")
        .update({
          notification_sent: true,
          notified_at: new Date().toISOString(),
        })
        .eq("id", match.id);
    } catch (err) {
      logError("saved_search.notification.failed", {
        match_id: match.id,
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }
}
/**
 * Send daily or weekly digest notifications for saved search matches.
 * For each saved search with the given frequency, finds unnotified matches
 * and sends a single digest notification summarising them.
 * Returns the number of digests sent.
 */
export async function sendSavedSearchDigest(
  frequency: "daily" | "weekly",
): Promise<number> {
  const supabase = await getSupabaseServiceRole();

  // Find all active saved searches with the given frequency
  const { data: savedSearches } = await supabase
    .from("saved_search")
    .select("id, buyer_profile_id, name")
    .eq("alert_frequency", frequency)
    .eq("is_paused", false);

  if (!savedSearches || savedSearches.length === 0) {
    logInfo("saved_search.digest.no_searches", { frequency });
    return 0;
  }

  let digestsSent = 0;

  for (const search of savedSearches as Array<{
    id: string;
    buyer_profile_id: string;
    name: string;
  }>) {
    // Find unnotified matches for this saved search
    const { data: matches } = await supabase
      .from("saved_search_match")
      .select("id, listing:listing_id ( title )")
      .eq("saved_search_id", search.id)
      .eq("notification_sent", false)
      .order("created_at", { ascending: false })
      .limit(10);

    if (!matches || matches.length === 0) continue;

    // Fetch notification preferences
    const { data: profile } = await supabase
      .from("profile")
      .select("notification_preferences")
      .eq("id", search.buyer_profile_id)
      .maybeSingle();

    const prefs = (profile as { notification_preferences?: Record<string, boolean> } | null)?.notification_preferences;
    if (prefs && prefs.saved_search_match === false) continue;

    const matchCount = matches.length;
    const titles = matches
      .map((m) => (m as { listing: { title: string } | null }).listing?.title)
      .filter((t): t is string => !!t);
    const preview = titles.slice(0, 3).join(", ");
    const suffix = matchCount > 3 ? ` and ${matchCount - 3} more` : "";

    try {
      await createNotification({
        profileId: search.buyer_profile_id,
        title: `${matchCount} new ${frequency} digest match${matchCount === 1 ? "" : "es"}`,
        message: `"${search.name}" matched: ${preview}${suffix}.`,
        type: "saved_search_match",
        relatedEntityId: search.id,
      });

      // Mark all matches as notified
      const matchIds = matches.map((m) => (m as { id: string }).id);
      await supabase
        .from("saved_search_match")
        .update({
          notification_sent: true,
          notified_at: new Date().toISOString(),
        })
        .in("id", matchIds);

      digestsSent++;
    } catch (err) {
      logError("saved_search.digest.failed", {
        saved_search_id: search.id,
        error: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  logInfo("saved_search.digest.completed", { frequency, digestsSent });
  return digestsSent;
}
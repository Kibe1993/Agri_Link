import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createNotification } from "@/services/notification.service";
import { logInfo, logError } from "@/lib/logger";
import type { BuyerRequest } from "@/types/buyer-request.types";
import { applyBehaviouralDecay } from "@/services/behavioural.service";
import { drainMatchQueue } from "@/services/saved-search.service";

const EXPIRY_WARNING_WINDOW_DAYS = 7;

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await getSupabaseServiceRole();
    const now = new Date();
    const nowIso = now.toISOString();
    const warningThreshold = new Date(
      now.getTime() + EXPIRY_WARNING_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString();

    const { data: expiredListings } = await supabase
      .from("listing")
      .select("id, title, seller_profile_id")
      .eq("status", "active")
      .lt("expires_at", nowIso);

    const listingResults: Array<{ listingId: string; expired: boolean }> = [];

    if (expiredListings) {
      for (const row of expiredListings) {
        try {
          const { error: rpcError } = await supabase.rpc(
            "transition_listing_status",
            {
              p_listing_id: row.id,
              p_new_status: "expired",
              p_actor: "system",
              p_reason: "Listing expired",
            },
          );

          if (rpcError) {
            logError("cron.listing_expiry.transition_failed", {
              listing_id: row.id,
              error: rpcError.message,
            });
            listingResults.push({ listingId: row.id, expired: false });
            continue;
          }

          await createNotification({
            profileId: row.seller_profile_id,
            title: "Listing expired",
            message: `Your listing "${row.title}" has expired. You can renew it to keep it active.`,
            type: "listing_expiry",
            relatedEntityId: row.id,
          });

          listingResults.push({ listingId: row.id, expired: true });
        } catch (err) {
          logError("cron.listing_expiry.exception", {
            listing_id: row.id,
            error: err instanceof Error ? err.message : "Unknown error",
          });
          listingResults.push({ listingId: row.id, expired: false });
        }
      }
    }

    const { data: expiredRequests } = await supabase
      .from("buyer_request")
      .select("*")
      .eq("status", "active")
      .lt("expires_at", nowIso);

    const requestResults: Array<{ requestId: string; expired: boolean }> = [];

    if (expiredRequests) {
      for (const req of expiredRequests as BuyerRequest[]) {
        try {
          const { error } = await supabase
            .from("buyer_request")
            .update({ status: "expired" })
            .eq("id", req.id);

          if (error) {
            requestResults.push({ requestId: req.id, expired: false });
            continue;
          }

          await createNotification({
            profileId: req.profile_id,
            title: "Buyer request expired",
            message: `Your buyer request "${req.title}" has expired. You can renew it to keep it active.`,
            type: "listing_expiry",
            relatedEntityId: req.id,
          });

          requestResults.push({ requestId: req.id, expired: true });
        } catch {
          requestResults.push({ requestId: req.id, expired: false });
        }
      }
    }

    const { data: expiringListings } = await supabase
      .from("listing")
      .select("id, title, seller_profile_id, expires_at")
      .eq("status", "active")
      .eq("expiry_warning_sent", false)
      .lt("expires_at", warningThreshold)
      .gt("expires_at", nowIso);

    const warningResults: Array<{ listingId: string; notified: boolean }> = [];

    if (expiringListings) {
      for (const row of expiringListings) {
        try {
          await createNotification({
            profileId: row.seller_profile_id,
            title: "Listing expiring soon",
            message: `Your listing "${row.title}" will expire on ${new Date(row.expires_at ?? nowIso).toLocaleDateString()}. Renew it to keep it active.`,
            type: "listing_expiry",
            relatedEntityId: row.id,
          });

          const { error } = await supabase
            .from("listing")
            .update({ expiry_warning_sent: true })
            .eq("id", row.id);

          if (error) {
            warningResults.push({ listingId: row.id, notified: false });
            continue;
          }

          warningResults.push({ listingId: row.id, notified: true });
        } catch (err) {
          logError("cron.listing_expiry.warning_failed", {
            listing_id: row.id,
            error: err instanceof Error ? err.message : "Unknown error",
          });
          warningResults.push({ listingId: row.id, notified: false });
        }
      }
    }

    logInfo("cron.listing_expiry.completed", {
      listings_expired: listingResults.length,
      requests_expired: requestResults.length,
      warnings_sent: warningResults.length,
    });

    let decayedEvents = 0;
    try {
      logInfo("behavioural.decay.started", {});
      decayedEvents = await applyBehaviouralDecay();
      logInfo("behavioural.decay.completed", { decayed_events: decayedEvents });
    } catch (err) {
      logError("behavioural.decay.failed", {
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }

    let drainedMatches = 0;
    try {
      logInfo("saved_search.queue.drain_started", {});
      drainedMatches = await drainMatchQueue();
      logInfo("saved_search.queue.drain_completed", { drained: drainedMatches });
    } catch (err) {
      logError("saved_search.queue.drain_failed", {
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }

    return NextResponse.json(
      {
        listingsExpired: listingResults.length,
        requestsExpired: requestResults.length,
        warningsSent: warningResults.length,
        listingResults,
        requestResults,
        warningResults,
        behaviouralDecayedEvents: decayedEvents,
        savedSearchMatchesDrained: drainedMatches,
      },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Expiry cron failed";
    logError("cron.listing_expiry.fatal", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
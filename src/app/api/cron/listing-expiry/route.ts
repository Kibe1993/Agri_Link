import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createNotification } from "@/services/notification.service";
import { logInfo, logError } from "@/lib/logger";
import type { BuyerRequest } from "@/types/buyer-request.types";

import { timingSafeEqual } from "crypto";


const EXPIRY_WARNING_WINDOW_DAYS = 7;

/** SE-2: constant-time comparison for cron secret */
function isCronAuthorized(authHeader: string | null, cronSecret: string | undefined): boolean {
  if (!cronSecret || !authHeader) return false;
  const expected = `Bearer ${cronSecret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!isCronAuthorized(authHeader, cronSecret)) {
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
      // Batch all listing expiry processing in parallel (was sequential for-loop)
      const settled = await Promise.allSettled(
        expiredListings.map(async (row) => {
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
            return { listingId: row.id, expired: false };
          }

          await createNotification({
            profileId: row.seller_profile_id,
            title: "Listing expired",
            message: `Your listing "${row.title}" has expired. You can renew it to keep it active.`,
            type: "listing_expiry",
            relatedEntityId: row.id,
          });

          return { listingId: row.id, expired: true };
        }),
      );
      for (const [i, r] of settled.entries()) {
        if (r.status === "fulfilled") {
          listingResults.push(r.value);
        } else {
          const row = expiredListings[i];
          logError("cron.listing_expiry.exception", {
            listing_id: row?.id ?? "unknown",
            error: r.reason instanceof Error ? r.reason.message : "Unknown error",
          });
          listingResults.push({ listingId: row?.id ?? "unknown", expired: false });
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
      const reqs = expiredRequests as BuyerRequest[];
      const settled = await Promise.allSettled(
        reqs.map(async (req) => {
          const { error } = await supabase
            .from("buyer_request")
            .update({ status: "expired" })
            .eq("id", req.id);

          if (error) {
            return { requestId: req.id, expired: false };
          }

          await createNotification({
            profileId: req.profile_id,
            title: "Buyer request expired",
            message: `Your buyer request "${req.title}" has expired. You can renew it to keep it active.`,
            type: "listing_expiry",
            relatedEntityId: req.id,
          });

          return { requestId: req.id, expired: true };
        }),
      );
      for (const [i, r] of settled.entries()) {
        if (r.status === "fulfilled") {
          requestResults.push(r.value);
        } else {
          requestResults.push({ requestId: reqs[i]?.id ?? "unknown", expired: false });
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
      const settled = await Promise.allSettled(
        expiringListings.map(async (row) => {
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
            return { listingId: row.id, notified: false };
          }

          return { listingId: row.id, notified: true };
        }),
      );
      for (const [i, r] of settled.entries()) {
        if (r.status === "fulfilled") {
          warningResults.push(r.value);
        } else {
          const row = expiringListings[i];
          logError("cron.listing_expiry.warning_failed", {
            listing_id: row?.id ?? "unknown",
            error: r.reason instanceof Error ? r.reason.message : "Unknown error",
          });
          warningResults.push({ listingId: row?.id ?? "unknown", notified: false });
        }
      }
    }

    logInfo("cron.listing_expiry.completed", {
      listings_expired: listingResults.length,
      requests_expired: requestResults.length,
      warnings_sent: warningResults.length,
    });

    return NextResponse.json(
      {
        listingsExpired: listingResults.length,
        requestsExpired: requestResults.length,
        warningsSent: warningResults.length,
        listingResults,
        requestResults,
        warningResults,
      },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Expiry cron failed";
    logError("cron.listing_expiry.fatal", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
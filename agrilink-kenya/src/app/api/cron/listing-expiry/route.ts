import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/server";
import { recordStatusChange } from "@/services/listing.service";
import type { Listing } from "@/types/listing.types";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await getSupabaseServiceRole();
    const now = new Date().toISOString();

    const { data: expiredListings } = await supabase
      .from("listing")
      .select("*")
      .eq("status", "active")
      .lt("expires_at", now);

    if (!expiredListings) {
      return NextResponse.json({ expired: 0 }, { status: 200 });
    }

    const results: Array<{ listingId: string; expired: boolean }> = [];

    for (const row of expiredListings as Listing[]) {
      try {
        const { error } = await supabase
          .from("listing")
          .update({ status: "expired" })
          .eq("id", row.id);

        if (error) {
          results.push({ listingId: row.id, expired: false });
          continue;
        }

        await recordStatusChange(row.id, "active", "expired", "system", "Listing expired");
        results.push({ listingId: row.id, expired: true });
      } catch {
        results.push({ listingId: row.id, expired: false });
      }
    }

    return NextResponse.json({ expired: results.length, results }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Expiry cron failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
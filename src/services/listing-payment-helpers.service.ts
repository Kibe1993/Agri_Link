import { getSupabaseServiceRole } from "@/lib/supabase/service-role";

export async function hasListingPayment(listingId: string): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("payment")
    .select("id")
    .eq("listing_id", listingId)
    .in("status", ["pending", "successful"])
    .limit(1);
  return (data?.length ?? 0) > 0;
}
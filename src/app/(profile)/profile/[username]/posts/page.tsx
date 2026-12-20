import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { ProfilePosts } from "@/components/profile/profile-posts";
import { notFound, redirect } from "next/navigation";

type ListingStatus =
  | "draft"
  | "awaiting_payment"
  | "payment_processing"
  | "pending_review"
  | "active"
  | "sold"
  | "expired"
  | "suspended"
  | "rejected"
  | "corrections_requested"
  | "paused";

const FILTER_TO_STATUSES: Record<string, ListingStatus[]> = {
  draft: ["draft", "awaiting_payment", "payment_processing", "corrections_requested"],
  published: ["active"],
  expired: ["expired"],
  paused: ["suspended"],
};

export default async function ProfilePostsPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ filter?: string }>;
}) {
  const { username } = await params;
  const { filter } = await searchParams;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const supabase = await getSupabaseAuthenticated();
  let query = supabase
    .from("listing")
    .select("id, title, slug, price, currency, status, publication_state, payment_state, entitlement_state, verification_state, moderation_status, commercial_classification, commercial_bracket_id, created_at")
    .eq("seller_profile_id", session.profile!.id)
    .is("deleted_at", null);

  const statuses = filter ? FILTER_TO_STATUSES[filter] : undefined;
  if (statuses) {
    query = query.in("status", statuses);
  }

  const { data: posts } = await query.order("created_at", { ascending: false });

  return <ProfilePosts posts={posts ?? []} username={username} />;
}
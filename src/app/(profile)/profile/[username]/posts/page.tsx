import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { ProfilePosts } from "@/components/profile/profile-posts";
import { notFound, redirect } from "next/navigation";

export default async function ProfilePostsPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const supabase = await getSupabaseAuthenticated();
  const { data: posts } = await supabase
    .from("listing")
    .select("id, title, slug, price, currency, status, publication_state, payment_state, entitlement_state, verification_state, moderation_status, commercial_classification, commercial_bracket_id, created_at")
    .eq("seller_profile_id", session.profile!.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return <ProfilePosts posts={posts ?? []} username={username} />;
}
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { ProfileSubscriptions } from "@/components/profile/profile-subscriptions";
import { notFound, redirect } from "next/navigation";

export default async function ProfileSubscriptionsPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const supabase = await getSupabaseAuthenticated();
  const { data: subscriptions } = await supabase
    .from("subscription")
    .select("*")
    .eq("profile_id", session.profile!.id)
    .order("created_at", { ascending: false });

  return <ProfileSubscriptions subscriptions={subscriptions ?? []} />;
}
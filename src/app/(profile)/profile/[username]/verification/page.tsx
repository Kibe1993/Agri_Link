import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { ProfileVerification } from "@/components/profile/profile-verification";
import { notFound, redirect } from "next/navigation";

export default async function ProfileVerificationPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const supabase = await getSupabaseAuthenticated();
  const { data: submissions } = await supabase
    .from("verification_submission")
    .select("*")
    .eq("submitted_by_profile_id", session.profile!.id)
    .order("created_at", { ascending: false });

  return <ProfileVerification submissions={submissions ?? []} />;
}
import { getSession } from "@/services/auth.service";
import { getProfileByClerkId } from "@/services/profile.service";
import { ProfileSettings } from "@/components/profile/profile-settings";
import { notFound, redirect } from "next/navigation";

export default async function ProfileSettingsPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const profile = await getProfileByClerkId(session.clerkUserId);
  if (!profile) notFound();

  return <ProfileSettings profile={profile} />;
}
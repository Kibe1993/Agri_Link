import { getSession } from "@/services/auth.service";
import { resolveProfileRoute } from "@/services/profile-route.service";
import { getProfileOverview } from "@/services/unified-profile.service";
import { ProfileOverview } from "@/components/profile/profile-overview";
import { ProfilePublic } from "@/components/profile/profile-public";
import { notFound } from "next/navigation";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();

  const routeResult = await resolveProfileRoute(username, session).catch(() => notFound());

  if (routeResult.isOwner && session) {
    const overview = await getProfileOverview(session, routeResult.profile.id, true);
    return <ProfileOverview profile={overview} username={username} />;
  }

  return <ProfilePublic profile={routeResult.profile} />;
}
import { getSession } from "@/services/auth.service";
import { resolveProfileRoute } from "@/services/profile-route.service";
import { ProfileShell } from "@/components/profile/profile-shell";
import { notFound } from "next/navigation";

export default async function ProfileUsernameLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();

  const routeResult = await resolveProfileRoute(username, session).catch(() => notFound());

  return (
    <ProfileShell username={username} viewMode={routeResult.viewMode} isOwner={routeResult.isOwner}>
      {children}
    </ProfileShell>
  );
}
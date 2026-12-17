import { getSession } from "@/services/auth.service";
import { getSavedItems } from "@/services/saved-items.service";
import { ProfileSaved } from "@/components/profile/profile-saved";
import { notFound, redirect } from "next/navigation";

export default async function ProfileSavedPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const saved = await getSavedItems(session);
  return <ProfileSaved saved={saved} />;
}